// Elementos do DOM
document.addEventListener('DOMContentLoaded', () => {
    // Configuração do canvas
    const canvas = document.getElementById('mazeCanvas');
    const ctx = canvas.getContext('2d');
    const rowsInput = document.getElementById('rows');
    const colsInput = document.getElementById('cols');
    const resetBtn = document.getElementById('reset-grid-btn');
    const clearPathBtn = document.getElementById('clear-path-btn');
    const solveBtn = document.getElementById('solve-btn');
    const statusText = document.getElementById('status-text');

    // Estado do jogo
    let state = {
        grid: [],
        numRows: 20,
        numCols: 20,
        cellSize: 30,
        startNode: null,
        endNode: null,
        isDrawing: false,
        isSolving: false,
        animationId: null
    };

    // Cores
    const COLORS = {
        WALL: '#333',
        PATH: '#fff',
        START: '#28a745',
        END: '#dc3545',
        VISITED: '#add8e6',
        FRONTIER: '#ffc107',
        SOLUTION: '#17a2b8'
    };

    // Inicialização
    function initializeGrid() {
        state.numRows = Math.max(5, Math.min(50, parseInt(rowsInput.value) || 20));
        state.numCols = Math.max(5, Math.min(50, parseInt(colsInput.value) || 20));
        
        // Atualiza os inputs
        rowsInput.value = state.numRows;
        colsInput.value = state.numCols;
        
        // Limpa o grid
        state.grid = [];
        state.startNode = null;
        state.endNode = null;
        state.isSolving = false;
        
        // Cancela animação em andamento
        if (state.animationId) {
            cancelAnimationFrame(state.animationId);
            state.animationId = null;
        }
        
        // Cria o grid vazio
        for (let r = 0; r < state.numRows; r++) {
            const row = [];
            for (let c = 0; c < state.numCols; c++) {
                row.push({
                    row: r,
                    col: c,
                    type: 'path',
                    visited: false,
                    parent: null
                });
            }
            state.grid.push(row);
        }
        
        // Redimensiona o canvas
        canvas.width = state.numCols * state.cellSize;
        canvas.height = state.numRows * state.cellSize;
        
        // Desenha o grid
        drawGrid();
        
        // Define os nós de início e fim
        setStartNode(0, 0);
        setEndNode(state.numRows - 1, state.numCols - 1);
        
        updateStatus('Labirinto reiniciado. Defina as paredes e clique em "Resolver Labirinto".');
    }
    
    // Função para desenhar o grid
    function drawGrid() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Desenha cada célula
        for (let r = 0; r < state.numRows; r++) {
            for (let c = 0; c < state.numCols; c++) {
                drawCell(r, c);
            }
        }
    }
    
    // Função para desenhar uma célula
    function drawCell(row, col, type = null) {
        const cell = state.grid[row]?.[col];
        if (!cell) return;
        
        // Usa o tipo fornecido ou o tipo da célula
        const cellType = type || cell.type;
        
        // Calcula a posição
        const x = col * state.cellSize;
        const y = row * state.cellSize;
        
        // Define a cor com base no tipo
        let color = COLORS.PATH;
        switch(cellType) {
            case 'wall': color = COLORS.WALL; break;
            case 'start': color = COLORS.START; break;
            case 'end': color = COLORS.END; break;
            case 'visited': color = COLORS.VISITED; break;
            case 'frontier': color = COLORS.FRONTIER; break;
            case 'solution': color = COLORS.SOLUTION; break;
        }
        
        // Desenha a célula
        ctx.fillStyle = color;
        ctx.fillRect(x, y, state.cellSize, state.cellSize);
        
        // Desenha a borda
        ctx.strokeStyle = '#ddd';
        ctx.strokeRect(x, y, state.cellSize, state.cellSize);
    }
    
    // Função para definir o nó de início
    function setStartNode(row, col) {
        // Remove o nó de início anterior, se existir
        if (state.startNode) {
            const { row: prevRow, col: prevCol } = state.startNode;
            if (state.grid[prevRow]?.[prevCol]?.type === 'start') {
                state.grid[prevRow][prevCol].type = 'path';
                drawCell(prevRow, prevCol, 'path');
            }
        }
        
        // Define o novo nó de início
        state.startNode = { row, col };
        state.grid[row][col].type = 'start';
        drawCell(row, col, 'start');
    }
    
    // Função para definir o nó de fim
    function setEndNode(row, col) {
        // Remove o nó de fim anterior, se existir
        if (state.endNode) {
            const { row: prevRow, col: prevCol } = state.endNode;
            if (state.grid[prevRow]?.[prevCol]?.type === 'end') {
                state.grid[prevRow][prevCol].type = 'path';
                drawCell(prevRow, prevCol, 'path');
            }
        }
        
        // Define o novo nó de fim
        state.endNode = { row, col };
        state.grid[row][col].type = 'end';
        drawCell(row, col, 'end');
    }
    
    // Função para alternar parede
    function toggleWall(row, col) {
        const cell = state.grid[row]?.[col];
        if (!cell) return;
        
        // Não permite alterar início e fim
        if (cell.type === 'start' || cell.type === 'end') {
            return;
        }
        
        // Alterna entre parede e caminho
        if (cell.type === 'wall') {
            cell.type = 'path';
        } else {
            cell.type = 'wall';
        }
        
        drawCell(row, col, cell.type);
    }
    
    // Função para limpar o caminho
    function clearPath() {
        if (state.isSolving) {
            state.isSolving = false;
            if (state.animationId) {
                cancelAnimationFrame(state.animationId);
                state.animationId = null;
            }
        }
        
        // Reseta o estado das células
        for (let r = 0; r < state.numRows; r++) {
            for (let c = 0; c < state.numCols; c++) {
                const cell = state.grid[r][c];
                if (cell.type === 'visited' || cell.type === 'frontier' || cell.type === 'solution') {
                    cell.type = 'path';
                    cell.visited = false;
                    cell.parent = null;
                    drawCell(r, c, 'path');
                }
            }
        }
        
        // Redesenha início e fim
        if (state.startNode) {
            drawCell(state.startNode.row, state.startNode.col, 'start');
        }
        if (state.endNode) {
            drawCell(state.endNode.row, state.endNode.col, 'end');
        }
    }
    
    // Função para obter vizinhos válidos
    function getNeighbors(row, col) {
        const neighbors = [];
        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1] // Cima, baixo, esquerda, direita
        ];
        
        for (const [dr, dc] of directions) {
            const nr = row + dr;
            const nc = col + dc;
            
            // Verifica se está dentro dos limites e não é parede
            if (nr >= 0 && nr < state.numRows && nc >= 0 && nc < state.numCols) {
                const cell = state.grid[nr][nc];
                if (cell.type !== 'wall') {
                    neighbors.push({ row: nr, col: nc });
                }
            }
        }
        
        return neighbors;
    }
    
    // Algoritmo BFS (Busca em Largura)
    async function bfs() {
        const { startNode, endNode } = state;
        if (!startNode || !endNode) {
            updateStatus('Defina os pontos de início e fim primeiro!', 'error');
            return null;
        }
        
        // Limpa o caminho anterior
        clearPath();
        state.isSolving = true;
        
        // Inicializa a fila com o nó inicial
        const queue = [{ 
            row: startNode.row, 
            col: startNode.col, 
            path: [{ row: startNode.row, col: startNode.col }] 
        }];
        
        // Conjunto para armazenar nós visitados
        const visited = new Set([`${startNode.row},${startNode.col}`]);
        
        // Enquanto houver nós para visitar
        while (queue.length > 0 && state.isSolving) {
            // Pega o próximo nó da fila
            const { row, col, path } = queue.shift();
            
            // Se chegou ao destino, retorna o caminho
            if (row === endNode.row && col === endNode.col) {
                return path;
            }
            
            // Marca como visitado (se não for início nem fim)
            if (!(row === startNode.row && col === startNode.col) && 
                !(row === endNode.row && col === endNode.col)) {
                state.grid[row][col].type = 'visited';
                drawCell(row, col, 'visited');
            }
            
            // Para cada vizinho
            for (const neighbor of getNeighbors(row, col)) {
                const key = `${neighbor.row},${neighbor.col}`;
                
                // Se o vizinho ainda não foi visitado
                if (!visited.has(key)) {
                    visited.add(key);
                    state.grid[neighbor.row][neighbor.col].parent = { row, col };
                    
                    // Desenha a fronteira (se não for o nó final)
                    if (!(neighbor.row === endNode.row && neighbor.col === endNode.col)) {
                        state.grid[neighbor.row][neighbor.col].type = 'frontier';
                        drawCell(neighbor.row, neighbor.col, 'frontier');
                    }
                    
                    // Adiciona à fila com o caminho atualizado
                    queue.push({
                        row: neighbor.row,
                        col: neighbor.col,
                        path: [...path, { row: neighbor.row, col: neighbor.col }]
                    });
                }
            }
            
            // Pequeno atraso para animação
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        return null; // Retorna null se não encontrar caminho
    }
    
    // Função para atualizar a mensagem de status
    function updateStatus(message, type = 'info') {
        statusText.textContent = message;
        statusText.className = `message ${type}`;
    }
    
    // Função para desenhar o caminho da solução
    function drawSolution(path) {
        if (!path || path.length === 0) return;
        
        // Desenha o caminho da solução
        for (const { row, col } of path) {
            if (!(row === state.startNode.row && col === state.startNode.col) &&
                !(row === state.endNode.row && col === state.endNode.col)) {
                state.grid[row][col].type = 'solution';
                drawCell(row, col, 'solution');
            }
        }
        
        // Redesenha início e fim por cima
        drawCell(state.startNode.row, state.startNode.col, 'start');
        drawCell(state.endNode.row, state.endNode.col, 'end');
    }
    
    // Event Listeners
    canvas.addEventListener('mousedown', (e) => {
        if (state.isSolving) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const col = Math.floor(x / state.cellSize);
        const row = Math.floor(y / state.cellSize);
        
        // Se clicou fora do grid, não faz nada
        if (row < 0 || row >= state.numRows || col < 0 || col >= state.numCols) return;
        
        if (e.button === 2) { // Botão direito - Define início/fim
            // Se clicou no início, remove o início
            if (state.startNode && state.startNode.row === row && state.startNode.col === col) {
                setStartNode(-1, -1);
            } 
            // Se clicou no fim, remove o fim
            else if (state.endNode && state.endNode.row === row && state.endNode.col === col) {
                setEndNode(-1, -1);
            }
            // Se não tem início, define como início
            else if (!state.startNode) {
                setStartNode(row, col);
            }
            // Se não tem fim, define como fim
            else if (!state.endNode) {
                setEndNode(row, col);
            }
            // Se já tem os dois, não faz nada (o usuário precisa remover um primeiro)
        } else { // Botão esquerdo - Adiciona/remove parede
            state.isDrawing = true;
            toggleWall(row, col);
        }
    });
    
    canvas.addEventListener('mousemove', (e) => {
        if (!state.isDrawing || state.isSolving) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const col = Math.floor(x / state.cellSize);
        const row = Math.floor(y / state.cellSize);
        
        if (row >= 0 && row < state.numRows && col >= 0 && col < state.numCols) {
            toggleWall(row, col);
        }
    });
    
    canvas.addEventListener('mouseup', () => {
        state.isDrawing = false;
    });
    
    canvas.addEventListener('mouseleave', () => {
        state.isDrawing = false;
    });
    
    // Previne o menu de contexto com botão direito
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
    });
    
    // Botões
    resetBtn.addEventListener('click', () => {
        initializeGrid();
    });
    
    clearPathBtn.addEventListener('click', () => {
        clearPath();
        updateStatus('Caminho limpo.');
    });
    
    // Resolve o labirinto usando BFS
    solveBtn.addEventListener('click', async () => {
        // Se já está resolvendo, cancela
        if (state.isSolving) {
            state.isSolving = false;
            if (state.animationId) {
                cancelAnimationFrame(state.animationId);
                state.animationId = null;
            }
            updateStatus('Busca interrompida.');
            return;
        }
        
        // Verifica se tem início e fim definidos
        if (!state.startNode) {
            updateStatus('Defina o ponto de início (clique com o botão direito)!', 'error');
            return;
        }
        
        if (!state.endNode) {
            updateStatus('Defina o ponto de fim (clique com o botão direito)!', 'error');
            return;
        }
        
        updateStatus('Buscando caminho com BFS...');
        
        try {
            // Executa o BFS
            const path = await bfs();
            
            // Mostra o resultado
            if (path) {
                drawSolution(path);
                updateStatus('Caminho encontrado!', 'success');
            } else {
                updateStatus('Não foi possível encontrar um caminho!', 'error');
            }
        } catch (error) {
            console.error('Erro ao buscar caminho:', error);
            updateStatus('Ocorreu um erro ao buscar o caminho.', 'error');
        } finally {
            state.isSolving = false;
        }
    });
    
    // Inicializa o grid
    initializeGrid();
});