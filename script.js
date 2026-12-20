
"use strict";

const $ = id => document.getElementById(id);
const rand = n => Math.floor(Math.random() * n);
const choose = arr => arr[rand(arr.length)];

/* =========================================
   NAVEGACIÓN
========================================= */

const views = [...document.querySelectorAll(".view")];

function showSection(id) {
    const target = $(id);
    if (!target || !target.classList.contains("view")) return;

    views.forEach(v => v.classList.toggle("active", v === target));

    document.querySelectorAll(".nav-link").forEach(b => {
        b.classList.toggle("active", b.dataset.section === id);
    });

    if (id === "pacman" && !pacFinished && !pacTimer) {
        pacTimer = setInterval(pacStep, 145);
    }
    if (id === "snake") drawSnake();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-link").forEach(b => {
    b.addEventListener("click", () => showSection(b.dataset.section));
});

/* =========================================
   PAC-MAN
========================================= */

const pc = $("pacCanvas");
const pctx = pc.getContext("2d");
const tile = 28;

const mazeSeed = [
    "####################",
    "#........##........#",
    "#.##.###.##.###.##..#",
    "#..................#",
    "#.##.#.######.#.##..#",
    "#....#...##...#.....#",
    "####.###.##.###.#####",
    "####.#........#.#####",
    "#....#.##..##.#......#",
    "#.####.#....#.####...#",
    "#......#....#........",
    "####################"
].map(row => row.slice(0, 19).padEnd(19, "#") + "#");

let maze = [];
let pac = { x: 1, y: 1, dir: "right" };
let ghosts = [];
let pacScore = 0;
let pacTimer = null;
let pacFinished = false;

const dirs = {
    up: [0, -1], down: [0, 1],
    left: [-1, 0], right: [1, 0]
};

function resetPac() {
    clearInterval(pacTimer);
    pacTimer = null;
    maze = mazeSeed.map(r => r.split(""));
    pac = { x: 1, y: 1, dir: "right" };
    ghosts = [
        { x: 18, y: 1, c: "#f472b6" },
        { x: 18, y: 10, c: "#67e8f9" }
    ];
    pacScore = 0;
    pacFinished = false;
    $("pacScore").textContent = "0";
    $("pacMessage").textContent = "¡Recoge todos los puntos!";
    drawPac();

    if ($("pacman").classList.contains("active")) {
        pacTimer = setInterval(pacStep, 145);
    }
}

function drawPac() {
    pctx.fillStyle = "#080812";
    pctx.fillRect(0, 0, pc.width, pc.height);

    const ox = (pc.width - mazeSeed[0].length * tile) / 2;
    const oy = (pc.height - mazeSeed.length * tile) / 2;

    maze.forEach((row, y) => row.forEach((c, x) => {
        const X = ox + x * tile;
        const Y = oy + y * tile;

        if (c === "#") {
            pctx.fillStyle = "#29235d";
            pctx.fillRect(X, Y, tile - 1, tile - 1);
        } else if (c === ".") {
            pctx.fillStyle = "#f7d9a6";
            pctx.beginPath();
            pctx.arc(X + tile / 2, Y + tile / 2, 2.4, 0, Math.PI * 2);
            pctx.fill();
        }
    }));

    pctx.fillStyle = "#ffe05c";
    pctx.beginPath();
    pctx.arc(ox + pac.x * tile + tile / 2, oy + pac.y * tile + tile / 2, 11, 0, Math.PI * 2);
    pctx.fill();

    ghosts.forEach(g => {
        pctx.fillStyle = g.c;
        pctx.beginPath();
        pctx.arc(ox + g.x * tile + 14, oy + g.y * tile + 13, 10, Math.PI, 0);
        pctx.lineTo(ox + g.x * tile + 24, oy + g.y * tile + 24);
        pctx.lineTo(ox + g.x * tile + 18, oy + g.y * tile + 20);
        pctx.lineTo(ox + g.x * tile + 13, oy + g.y * tile + 24);
        pctx.lineTo(ox + g.x * tile + 7, oy + g.y * tile + 20);
        pctx.lineTo(ox + g.x * tile + 4, oy + g.y * tile + 24);
        pctx.closePath();
        pctx.fill();
    });
}

function pacStep() {
    const [dx, dy] = dirs[pac.dir];
    const nx = pac.x + dx, ny = pac.y + dy;

    if (maze[ny]?.[nx] && maze[ny][nx] !== "#") {
        pac.x = nx;
        pac.y = ny;

        if (maze[ny][nx] === ".") {
            maze[ny][nx] = " ";
            pacScore += 10;
            $("pacScore").textContent = pacScore;
        }
    }

    ghosts.forEach(g => {
        const options = Object.values(dirs)
            .map(([x, y]) => [g.x + x, g.y + y])
            .filter(([x, y]) => maze[y]?.[x] && maze[y][x] !== "#");

        if (options.length) {
            const pick = choose(options);
            g.x = pick[0];
            g.y = pick[1];
        }
    });

    if (ghosts.some(g => g.x === pac.x && g.y === pac.y)) {
        clearInterval(pacTimer);
        pacTimer = null;
        pacFinished = true;
        $("pacMessage").textContent = "¡Un fantasma te atrapó! Reinicia para volver a jugar.";
    } else if (!maze.some(row => row.includes("."))) {
        clearInterval(pacTimer);
        pacTimer = null;
        pacFinished = true;
        $("pacMessage").textContent = "¡Ganaste! Has recogido todos los puntos.";
    }

    drawPac();
}

function setPacDir(d) {
    if (pacFinished) return;
    const [dx, dy] = dirs[d];
    if (maze[pac.y + dy]?.[pac.x + dx] !== "#") pac.dir = d;
}

$("pacRestart").addEventListener("click", resetPac);
document.querySelectorAll("[data-pac]").forEach(b =>
    b.addEventListener("click", () => setPacDir(b.dataset.pac))
);

/* =========================================
   SERPIENTE
========================================= */

const sc = $("snakeCanvas");
const sctx = sc.getContext("2d");
const cell = 24, grid = 20;

let snake = [];
let food = {};
let sdir = { x: 1, y: 0 };
let nextDir = { x: 1, y: 0 };
let snakeTimer = null;
let snakeAlive = false;
let snakePoints = 0;

function placeFood() {
    do {
        food = { x: rand(grid), y: rand(grid) };
    } while (snake.some(p => p.x === food.x && p.y === food.y));
}

function resetSnake() {
    clearInterval(snakeTimer);
    snakeTimer = null;
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    sdir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    snakePoints = 0;
    snakeAlive = false;
    placeFood();
    $("snakeScore").textContent = "0";
    $("snakeMessage").textContent = "Pulsa una dirección para empezar.";
    drawSnake();
}

function drawSnake() {
    sctx.fillStyle = "#0b1020";
    sctx.fillRect(0, 0, 480, 480);
    sctx.strokeStyle = "#ffffff0b";

    for (let i = 0; i <= grid; i++) {
        sctx.beginPath();
        sctx.moveTo(i * cell, 0);
        sctx.lineTo(i * cell, 480);
        sctx.stroke();

        sctx.beginPath();
        sctx.moveTo(0, i * cell);
        sctx.lineTo(480, i * cell);
        sctx.stroke();
    }

    sctx.fillStyle = "#f472b6";
    sctx.beginPath();
    sctx.arc(food.x * cell + 12, food.y * cell + 12, 8, 0, Math.PI * 2);
    sctx.fill();

    snake.forEach((p, i) => {
        sctx.fillStyle = i === 0 ? "#c4b5fd" : "#8b72d6";
        sctx.beginPath();
        sctx.roundRect(p.x * cell + 2, p.y * cell + 2, 20, 20, 6);
        sctx.fill();
    });
}

function snakeStep() {
    sdir = nextDir;
    const head = { x: snake[0].x + sdir.x, y: snake[0].y + sdir.y };
    const eating = head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);

    if (head.x < 0 || head.y < 0 || head.x >= grid || head.y >= grid ||
        body.some(p => p.x === head.x && p.y === head.y)) {
        clearInterval(snakeTimer);
        snakeTimer = null;
        snakeAlive = false;
        $("snakeMessage").textContent = "¡Fin del juego! Pulsa Nueva partida.";
        return;
    }

    snake.unshift(head);

    if (eating) {
        snakePoints += 10;
        $("snakeScore").textContent = snakePoints;
        placeFood();
    } else {
        snake.pop();
    }
    drawSnake();
}

function changeSnake(d) {
    const map = {
        up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
        left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
    };
    const n = map[d];
    if (!n || (n.x === -sdir.x && n.y === -sdir.y)) return;
    nextDir = n;

    if (!snakeAlive) {
        snakeAlive = true;
        $("snakeMessage").textContent = "¡A por la comida!";
        snakeTimer = setInterval(snakeStep, 125);
    }
}

$("snakeRestart").addEventListener("click", resetSnake);
document.querySelectorAll("[data-snake]").forEach(b =>
    b.addEventListener("click", () => changeSnake(b.dataset.snake))
);

/* =========================================
   SOLITARIO
========================================= */

const suits = ["♠", "♥", "♦", "♣"];
const rankNames = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

let stock = [], waste = [], found = [[], [], [], []], cols = [];
let moves = 0, selected = null, history = [];

function deck() {
    const d = [];
    suits.forEach(s => rankNames.forEach((r, i) =>
        d.push({ s, r, v: i + 1, up: false, id: s + r + Math.random() })
    ));

    for (let i = d.length - 1; i > 0; i--) {
        const j = rand(i + 1);
        [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
}

function snapshot() {
    history.push(JSON.stringify({ stock, waste, found, cols, moves }));
    if (history.length > 40) history.shift();
}

function newSol() {
    const d = deck();
    stock = d;
    waste = [];
    found = [[], [], [], []];

    cols = Array.from({ length: 7 }, (_, i) => {
        const a = d.splice(0, i + 1);
        a.forEach((c, j) => c.up = j === a.length - 1);
        return a;
    });

    moves = 0;
    selected = null;
    history = [];
    renderSol();
}

function cardHTML(c, extra = "") {
    return `<button class="playing-card ${c.up ? "" : "back"} ${
        c.up && (c.s === "♥" || c.s === "♦") ? "red" : ""
    } ${extra}" data-card="${c.id}" draggable="${c.up}">
        ${c.up ? `${c.r}<span class="suit">${c.s}</span>` : ""}
    </button>`;
}

function isCardSelected(card, ci, cj) {
    return !!selected && selected.type === "col" && selected.i === ci &&
        cj >= selected.j && cols[ci][cj]?.id === card.id;
}

function renderSol() {
    $("solMoves").textContent = moves;
    $("solFoundCount").textContent = found.reduce((a, b) => a + b.length, 0) + " / 52";
    $("stock").innerHTML = stock.length ? cardHTML({ up: false, id: "stock" }) : "↻";
    $("waste").innerHTML = waste.length ? cardHTML(waste.at(-1)) : "";

    $("foundations").innerHTML = found.map((p, i) =>
        `<div class="pile foundation" data-found="${i}">${
            p.length ? cardHTML(p.at(-1)) : suits[i]
        }</div>`
    ).join("");

    $("tableau").innerHTML = cols.map((col, i) =>
        `<div class="column" data-col="${i}">${
            col.map((c, j) => `<div style="position:absolute;top:${j * 25}px;left:0;right:0">${
                cardHTML(c, isCardSelected(c, i, j) ? "selected" : "")
            }</div>`).join("")
        }</div>`
    ).join("");

    $("stock").onclick = () => {
        if (!stock.length) {
            if (!waste.length) return;
            snapshot();
            stock = waste.reverse().map(c => ({ ...c, up: false }));
            waste = [];
        } else {
            snapshot();
            const c = stock.pop();
            c.up = true;
            waste.push(c);
        }
        moves++;
        selected = null;
        renderSol();
    };

    $("waste").onclick = () => {
        if (waste.length) selectCard({ type: "waste" });
    };

    document.querySelectorAll("#foundations .foundation").forEach(el => {
        el.addEventListener("click", () => {
            if (selected) moveToFoundation(Number(el.dataset.found));
        });
    });

    document.querySelectorAll(".column").forEach(el => {
        el.addEventListener("click", () => moveToColumn(Number(el.dataset.col)));
    });

    document.querySelectorAll(".playing-card").forEach(el => {
        el.addEventListener("click", e => {
            const id = el.dataset.card;
            if (id === "stock" || el.closest(".foundation") || el.closest("#waste")) return;
            e.stopPropagation();

            const loc = findCard(id);
            if (!loc) return;

            const destCol = el.closest(".column");
            if (selected && destCol) {
                const dest = Number(destCol.dataset.col);
                if (selected.type !== "col" || selected.i !== dest) {
                    const old = selected;
                    moveToColumn(dest);
                    if (selected === old) selectCard(loc);
                } else selectCard(loc);
            } else selectCard(loc);
        });
    });
}

function findCard(id) {
    if (waste.length && waste.at(-1).id === id) return { type: "waste" };

    for (let i = 0; i < cols.length; i++) {
        const j = cols[i].findIndex(c => c.id === id);
        if (j >= 0 && cols[i][j].up) return { type: "col", i, j };
    }
    return null;
}

function getSelectedCards() {
    if (!selected) return [];
    if (selected.type === "waste") return waste.length ? [waste.at(-1)] : [];
    return cols[selected.i].slice(selected.j);
}

function removeSelected() {
    if (selected.type === "waste") return waste.pop();
    const pile = cols[selected.i];
    const part = pile.splice(selected.j);
    if (pile.length && !pile.at(-1).up) pile.at(-1).up = true;
    return part;
}

function selectCard(loc) {
    selected = loc;
    renderSol();
}

function moveToColumn(dest) {
    if (!selected) return;
    const part = getSelectedCards();
    const card = part[0];
    const target = cols[dest].at(-1);
    if (!card) return;

    if (selected.type === "col" && selected.i === dest) {
        selected = null;
        renderSol();
        return;
    }

    const valid = target
        ? target.up && target.v === card.v + 1 &&
          ((target.s === "♥" || target.s === "♦") !==
          (card.s === "♥" || card.s === "♦"))
        : card.v === 13;

    if (!valid) return;
    snapshot();
    removeSelected();
    cols[dest].push(...part);
    moves++;
    selected = null;
    renderSol();
}

function moveToFoundation(i) {
    if (!selected) return;
    const part = getSelectedCards();
    const c = part[0];
    const top = found[i].at(-1);
    if (part.length !== 1 || !c) return;

    const valid = top
        ? top.s === c.s && c.v === top.v + 1
        : c.v === 1 && suits[i] === c.s;

    if (!valid) return;
    snapshot();
    removeSelected();
    found[i].push(c);
    moves++;
    selected = null;
    renderSol();
}

$("solNew").addEventListener("click", newSol);
$("solUndo").addEventListener("click", () => {
    if (!history.length) return;
    const s = JSON.parse(history.pop());
    ({ stock, waste, found, cols, moves } = s);
    selected = null;
    renderSol();
});

/* =========================================
   MÚSICA
========================================= */

const musicForm = $("musicForm");
const musicQuery = $("musicQuery");
const musicStatus = $("musicStatus");
const trackList = $("trackList");
const audioPlayer = $("audioPlayer");
let musicSearchScript = null;
let musicSearchTimeout = null;

musicForm.addEventListener("submit", e => {
    e.preventDefault();
    const query = musicQuery.value.trim();

    if (!query) {
        musicStatus.textContent = "Escribe el nombre de un artista o canción.";
        return;
    }

    const searchButton = musicForm.querySelector('button[type="submit"]');
    searchButton.disabled = true;
    musicStatus.textContent = "🔎 Buscando canciones...";
    trackList.innerHTML = "";

    audioPlayer.pause();
    audioPlayer.removeAttribute("src");
    audioPlayer.load();

    clearTimeout(musicSearchTimeout);
    if (musicSearchScript) musicSearchScript.remove();

    const callbackName = "arcadeMusicResult";
    delete window[callbackName];

    window[callbackName] = data => {
        clearTimeout(musicSearchTimeout);
        if (musicSearchScript) musicSearchScript.remove();
        delete window[callbackName];
        searchButton.disabled = false;

        const tracks = Array.isArray(data.results) ? data.results : [];
        if (!tracks.length) {
            musicStatus.textContent = "No encontramos canciones. Prueba con otro nombre.";
            return;
        }

        musicStatus.textContent = `🎵 Encontramos ${tracks.length} canciones.`;

        tracks.forEach(track => {
            const card = document.createElement("article");
            card.className = "track";

            const img = document.createElement("img");
            img.src = track.artworkUrl100 || "";
            img.alt = "Portada del álbum";

            const info = document.createElement("div");
            info.className = "track-info";

            const title = document.createElement("strong");
            title.textContent = track.trackName || "Canción desconocida";

            const artist = document.createElement("span");
            artist.textContent = track.artistName || "Artista desconocido";

            const button = document.createElement("button");
            button.className = "play-track";
            button.type = "button";

            if (track.previewUrl) {
                button.textContent = "▶ Escuchar";
                button.addEventListener("click", async () => {
                    audioPlayer.pause();
                    audioPlayer.src = track.previewUrl;
                    audioPlayer.load();
                    $("nowTitle").textContent = track.trackName || "Reproduciendo";
                    $("nowArtist").textContent = track.artistName || "";

                    try {
                        await audioPlayer.play();
                        musicStatus.textContent = "▶ Reproduciendo: " + track.trackName;
                    } catch {
                        musicStatus.textContent = "Pulsa Play en el reproductor para escuchar.";
                    }
                });
            } else {
                button.textContent = "Sin vista previa";
                button.disabled = true;
            }

            info.append(title, artist);
            card.append(img, info, button);
            trackList.appendChild(card);
        });
    };

    const script = document.createElement("script");
    script.src = "https://itunes.apple.com/search?term=" +
        encodeURIComponent(query) +
        "&entity=song&limit=25&country=CO&callback=" + callbackName;

    script.onerror = () => {
        clearTimeout(musicSearchTimeout);
        delete window[callbackName];
        musicStatus.textContent = "No se pudo conectar con el catálogo musical. Revisa Internet.";
        searchButton.disabled = false;
        script.remove();
        musicSearchScript = null;
    };

    musicSearchScript = script;
    document.body.appendChild(script);

    musicSearchTimeout = setTimeout(() => {
        delete window[callbackName];
        musicStatus.textContent = "La búsqueda tardó demasiado. Inténtalo de nuevo.";
        searchButton.disabled = false;
        script.remove();
        musicSearchScript = null;
    }, 15000);
});

audioPlayer.addEventListener("error", () => {
    musicStatus.textContent = "No se pudo reproducir esta vista previa. Prueba otra canción.";
});

/* =========================================
   MEMORIA ORIGINAL
========================================= */

const symbols = ["🍓", "🍋", "🍇", "🍉", "🍒", "🥝", "🍍", "🥥"];
let cards = [], first = null, lock = false, movesMemory = 0, matched = 0;

function memoryReset() {
    cards = [...symbols, ...symbols].sort(() => Math.random() - .5);
    first = null;
    lock = false;
    movesMemory = 0;
    matched = 0;
    $("memMoves").textContent = 0;
    $("memStatus").textContent = "Encuentra las parejas iguales.";
    $("memoryGrid").innerHTML = "";

    cards.forEach((v, i) => {
        const b = document.createElement("button");
        b.className = "memory-card";
        b.textContent = "?";
        b.onclick = () => flip(b, i);
        $("memoryGrid").appendChild(b);
    });
}

function flip(btn, i) {
    if (lock || btn.classList.contains("revealed") || btn.classList.contains("matched")) return;
    btn.textContent = cards[i];
    btn.classList.add("revealed");

    if (first === null) {
        first = { btn, i };
        return;
    }

    movesMemory++;
    $("memMoves").textContent = movesMemory;

    if (cards[first.i] === cards[i]) {
        first.btn.classList.add("matched");
        btn.classList.add("matched");
        first = null;
        matched++;

        if (matched === 8) $("memStatus").textContent = `¡Ganaste en ${movesMemory} movimientos!`;
    } else {
        lock = true;
        const prev = first;
        first = null;
        setTimeout(() => {
            prev.btn.textContent = "?";
            btn.textContent = "?";
            prev.btn.classList.remove("revealed");
            btn.classList.remove("revealed");
            lock = false;
        }, 750);
    }
}

$("memStart").addEventListener("click", memoryReset);

/* =========================================
   TRES EN RAYA ORIGINAL - DOS JUGADORES
========================================= */

let board = Array(9).fill("");
let turn = "X";
let done = false;

const winLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

function tttReset() {
    board = Array(9).fill("");
    turn = "X";
    done = false;
    $("tttStatus").textContent = "Turno de X";
    tttDraw();
}

function tttDraw() {
    $("tttBoard").innerHTML = "";
    board.forEach((v, i) => {
        const b = document.createElement("button");
        b.textContent = v;
        b.setAttribute("aria-label", `Casilla ${i + 1} ${v}`);
        b.onclick = () => tttPlay(i);
        $("tttBoard").appendChild(b);
    });
}

function tttPlay(i) {
    if (done || board[i]) return;
    board[i] = turn;
    tttDraw();

    if (winLines.some(line => line.every(j => board[j] === turn))) {
        $("tttStatus").textContent = `¡${turn} gana!`;
        done = true;
    } else if (board.every(Boolean)) {
        $("tttStatus").textContent = "¡Empate!";
        done = true;
    } else {
        turn = turn === "X" ? "O" : "X";
        $("tttStatus").textContent = `Turno de ${turn}`;
    }
}

$("tttStart").addEventListener("click", tttReset);

/* =========================================
   MULTIPLAYER WITH BOT - MENÚ
========================================= */

const botMenu = $("botMenu");
const botPanels = [...document.querySelectorAll(".bot-game-panel")];

function openBotGame(id) {
    botMenu.style.display = "none";
    botPanels.forEach(p => p.classList.toggle("active", p.id === id));

    if (id === "botTtt") resetBotTtt();
    if (id === "connect4") resetConnect4();
    if (id === "hangman") resetHangman();
    if (id === "memoryBattle") resetMemoryBattle();
    if (id === "battleship") resetBattleship();
    if (id === "guess") resetGuess();
    if (id === "rps") resetRps();
}

function backBotMenu() {
    botPanels.forEach(p => p.classList.remove("active"));
    botMenu.style.display = "grid";
}

document.querySelectorAll("[data-bot-game]").forEach(b =>
    b.addEventListener("click", () => openBotGame(b.dataset.botGame))
);

document.querySelectorAll("[data-back-bot]").forEach(b =>
    b.addEventListener("click", backBotMenu)
);

/* =========================================
   1. TIC-TAC-TOE CONTRA BOT
========================================= */

let botBoard = Array(9).fill("");
let botTttDone = false;
let botTttScore = { win: 0, lose: 0, draw: 0 };

function botTttWinner(b, symbol) {
    return winLines.some(line => line.every(i => b[i] === symbol));
}

function updateBotTttScore() {
    $("botTttScore").textContent =
        `Victorias: ${botTttScore.win} | Derrotas: ${botTttScore.lose} | Empates: ${botTttScore.draw}`;
}

function drawBotTtt() {
    $("botTttBoard").innerHTML = "";
    botBoard.forEach((v, i) => {
        const b = document.createElement("button");
        b.textContent = v;
        b.disabled = !!v || botTttDone;
        b.addEventListener("click", () => playBotTtt(i));
        $("botTttBoard").appendChild(b);
    });
}

function resetBotTtt() {
    botBoard = Array(9).fill("");
    botTttDone = false;
    $("botTttStatus").textContent = "Tú eres X. El bot es O. ¡Empiezas tú!";
    drawBotTtt();
    updateBotTttScore();
}

function finishBotTtt(result) {
    botTttDone = true;
    if (result === "win") {
        botTttScore.win++;
        $("botTttStatus").textContent = "🎉 ¡Ganaste! ¡Muy bien!";
    } else if (result === "lose") {
        botTttScore.lose++;
        $("botTttStatus").textContent = "🤖 El bot ganó esta vez.";
    } else {
        botTttScore.draw++;
        $("botTttStatus").textContent = "🤝 ¡Empate!";
    }
    drawBotTtt();
    updateBotTttScore();
}

function findTttMove(symbol) {
    for (const i of botBoard.map((_, i) => i).filter(i => !botBoard[i])) {
        const copy = [...botBoard];
        copy[i] = symbol;
        if (botTttWinner(copy, symbol)) return i;
    }
    return null;
}

function botTttMove() {
    let move = findTttMove("O");
    if (move === null) move = findTttMove("X");
    if (move === null && !botBoard[4]) move = 4;

    if (move === null) {
        const corners = [0, 2, 6, 8].filter(i => !botBoard[i]);
        if (corners.length) move = choose(corners);
    }
    if (move === null) {
        const free = botBoard.map((v, i) => v ? null : i).filter(v => v !== null);
        if (free.length) move = choose(free);
    }
    if (move !== null) botBoard[move] = "O";
}

function playBotTtt(i) {
    if (botTttDone || botBoard[i]) return;
    botBoard[i] = "X";
    drawBotTtt();

    if (botTttWinner(botBoard, "X")) return finishBotTtt("win");
    if (botBoard.every(Boolean)) return finishBotTtt("draw");

    $("botTttStatus").textContent = "🤖 El bot está pensando...";
    setTimeout(() => {
        if (botTttDone) return;
        botTttMove();
        drawBotTtt();

        if (botTttWinner(botBoard, "O")) return finishBotTtt("lose");
        if (botBoard.every(Boolean)) return finishBotTtt("draw");
        $("botTttStatus").textContent = "Tu turno. Eres X.";
    }, 400);
}

$("botTttReset").addEventListener("click", resetBotTtt);

/* =========================================
   2. PIEDRA, PAPEL O TIJERA
========================================= */

let rpsPlayer = 0, rpsBot = 0, rpsRound = 0;
const rpsNames = {
    piedra: "✊ Piedra",
    papel: "✋ Papel",
    tijera: "✌️ Tijera"
};

function resetRps() {
    rpsPlayer = 0;
    rpsBot = 0;
    rpsRound = 0;
    $("rpsStatus").textContent = "Primero en ganar 3 rondas gana la partida.";
    $("rpsResult").textContent = "Elige tu jugada.";
    $("rpsScore").textContent = "Tú: 0 | Bot: 0";
    document.querySelectorAll("[data-rps]").forEach(b => b.disabled = false);
}

function playRps(player) {
    if (rpsPlayer === 3 || rpsBot === 3) return;

    const bot = choose(["piedra", "papel", "tijera"]);
    rpsRound++;

    let result;
    if (player === bot) {
        result = "¡Empate!";
    } else if (
        (player === "piedra" && bot === "tijera") ||
        (player === "papel" && bot === "piedra") ||
        (player === "tijera" && bot === "papel")
    ) {
        rpsPlayer++;
        result = "¡Ganaste esta ronda!";
    } else {
        rpsBot++;
        result = "El bot gana esta ronda.";
    }

    $("rpsResult").textContent =
        `Tú: ${rpsNames[player]} | Bot: ${rpsNames[bot]}. ${result}`;
    $("rpsScore").textContent = `Tú: ${rpsPlayer} | Bot: ${rpsBot}`;

    if (rpsPlayer === 3 || rpsBot === 3) {
        $("rpsStatus").textContent = rpsPlayer === 3
            ? "🏆 ¡Ganaste la partida!"
            : "🤖 El bot ganó la partida. ¡Inténtalo otra vez!";
        document.querySelectorAll("[data-rps]").forEach(b => b.disabled = true);
    }
}

document.querySelectorAll("[data-rps]").forEach(b =>
    b.addEventListener("click", () => playRps(b.dataset.rps))
);
$("rpsReset").addEventListener("click", resetRps);

/* =========================================
   3. CONNECT 4
========================================= */

const C4_ROWS = 6, C4_COLS = 7;
let c4 = [];
let c4Done = false;
let c4Busy = false;

function resetConnect4() {
    c4 = Array.from({ length: C4_ROWS }, () => Array(C4_COLS).fill(0));
    c4Done = false;
    c4Busy = false;
    $("c4Status").textContent = "Tú eres rojo 🔴. El bot es amarillo 🟡.";
    drawConnect4();
}

function drawConnect4() {
    const el = $("connect4Board");
    el.innerHTML = "";

    for (let r = 0; r < C4_ROWS; r++) {
        for (let c = 0; c < C4_COLS; c++) {
            const b = document.createElement("button");
            b.className = "c4-cell";
            if (c4[r][c] === 1) b.classList.add("red");
            if (c4[r][c] === 2) b.classList.add("yellow");
            b.disabled = c4Done || c4Busy || c4[0][c] !== 0;
            b.title = `Columna ${c + 1}`;
            b.addEventListener("click", () => playC4(c, 1));
            el.appendChild(b);
        }
    }
}

function c4Drop(board, col, player) {
    for (let r = C4_ROWS - 1; r >= 0; r--) {
        if (board[r][col] === 0) {
            board[r][col] = player;
            return r;
        }
    }
    return -1;
}

function c4Winner(board, p) {
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

    for (let r = 0; r < C4_ROWS; r++) {
        for (let c = 0; c < C4_COLS; c++) {
            if (board[r][c] !== p) continue;

            for (const [dr, dc] of directions) {
                let count = 1;
                for (let k = 1; k < 4; k++) {
                    const nr = r + dr * k, nc = c + dc * k;
                    if (board[nr]?.[nc] === p) count++;
                    else break;
                }
                if (count === 4) return true;
            }
        }
    }
    return false;
}

function c4CanWin(col, player) {
    const copy = c4.map(row => [...row]);
    if (c4Drop(copy, col, player) < 0) return false;
    return c4Winner(copy, player);
}

function botC4Move() {
    let options = [];

    for (let c = 0; c < C4_COLS; c++) {
        if (c4[0][c] === 0 && c4CanWin(c, 2)) return c;
    }

    for (let c = 0; c < C4_COLS; c++) {
        if (c4[0][c] === 0 && c4CanWin(c, 1)) return c;
    }

    options = [3, 2, 4, 1, 5, 0, 6].filter(c => c4[0][c] === 0);
    return choose(options);
}

function playC4(col, player) {
    if (c4Done || c4Busy || c4Drop(c4, col, player) < 0) return;
    drawConnect4();

    if (c4Winner(c4, 1)) {
        c4Done = true;
        $("c4Status").textContent = "🎉 ¡Ganaste Connect 4!";
        drawConnect4();
        return;
    }

    if (c4.every(row => row.every(Boolean))) {
        c4Done = true;
        $("c4Status").textContent = "¡Empate!";
        drawConnect4();
        return;
    }

    c4Busy = true;
    $("c4Status").textContent = "🤖 El bot está colocando su ficha...";
    drawConnect4();

    setTimeout(() => {
        const botCol = botC4Move();
        if (botCol !== undefined) c4Drop(c4, botCol, 2);

        if (c4Winner(c4, 2)) {
            c4Done = true;
            $("c4Status").textContent = "🤖 ¡El bot conectó cuatro! Ganó.";
        } else if (c4.every(row => row.every(Boolean))) {
            c4Done = true;
            $("c4Status").textContent = "¡Empate!";
        } else {
            $("c4Status").textContent = "Tu turno. ¡Conecta cuatro fichas!";
        }

        c4Busy = false;
        drawConnect4();
    }, 450);
}

$("c4Reset").addEventListener("click", resetConnect4);

/* =========================================
   4. AHORCADO
========================================= */

const hangWords = [
    "ARCADE", "COMPUTADORA", "VIDEOJUEGO", "MUSICA",
    "TECLADO", "AVENTURA", "PROGRAMAR", "PANTALLA",
    "JUGADOR", "DIVERSION", "ROBOT", "ESTRELLA"
];

let hangSecret = "";
let hangUsed = [];
let hangErrors = 0;
let hangDone = false;

function resetHangman() {
    hangSecret = choose(hangWords);
    hangUsed = [];
    hangErrors = 0;
    hangDone = false;
    $("hangStatus").textContent = "Adivina la palabra secreta.";
    drawHangman();
}

function drawHangman() {
    $("hangWord").innerHTML = "";
    [...hangSecret].forEach(letter => {
        const span = document.createElement("span");
        span.className = "hang-letter";
        span.textContent = hangUsed.includes(letter) || hangDone ? letter : "_";
        $("hangWord").appendChild(span);
    });

    $("hangLetters").textContent = "Letras usadas: " + (hangUsed.join(", ") || "ninguna");
    $("hangTries").textContent = `Intentos restantes: ${6 - hangErrors}`;
    $("hangKeyboard").innerHTML = "";

    "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("").forEach(letter => {
        const b = document.createElement("button");
        b.textContent = letter;
        b.disabled = hangUsed.includes(letter) || hangDone;
        b.addEventListener("click", () => guessHangman(letter));
        $("hangKeyboard").appendChild(b);
    });
}

function guessHangman(letter) {
    if (hangDone || hangUsed.includes(letter)) return;
    hangUsed.push(letter);

    if (!hangSecret.includes(letter)) hangErrors++;

    if ([...hangSecret].every(l => hangUsed.includes(l))) {
        hangDone = true;
        $("hangStatus").textContent = "🎉 ¡Ganaste! Adivinaste la palabra.";
    } else if (hangErrors >= 6) {
        hangDone = true;
        $("hangStatus").textContent = `😵 ¡Perdiste! La palabra era ${hangSecret}.`;
    } else {
        $("hangStatus").textContent = hangSecret.includes(letter)
            ? "¡Bien! Esa letra sí está."
            : "Esa letra no está. Intenta otra vez.";
    }
    drawHangman();
}

$("hangReset").addEventListener("click", resetHangman);

/* =========================================
   5. MEMORY BATTLE
========================================= */

const mbSymbols = ["🍓", "🍋", "🍇", "🍉", "🍒", "🥝", "🍍", "🥥"];
let mbCards = [];
let mbFound = [];
let mbTurn = "player";
let mbFirst = null;
let mbLock = false;
let mbPlayerScore = 0;
let mbBotScore = 0;
let mbBotMemory = {};

function resetMemoryBattle() {
    mbCards = [...mbSymbols, ...mbSymbols].sort(() => Math.random() - .5);
    mbFound = [];
    mbTurn = "player";
    mbFirst = null;
    mbLock = false;
    mbPlayerScore = 0;
    mbBotScore = 0;
    mbBotMemory = {};
    $("mbStatus").textContent = "Tu turno. Encuentra una pareja.";
    drawMemoryBattle();
    updateMemoryBattleScore();
}

function updateMemoryBattleScore() {
    $("mbScore").textContent = `Tú: ${mbPlayerScore} parejas | Bot: ${mbBotScore} parejas`;
}

function drawMemoryBattle() {
    const gridEl = $("mbGrid");
    gridEl.innerHTML = "";

    mbCards.forEach((v, i) => {
        const b = document.createElement("button");
        b.className = "memory-card";

        if (mbFound.includes(i)) {
            b.textContent = v;
            b.classList.add("matched");
            b.disabled = true;
        } else if (mbFirst === i || mbShowingSecond === i) {
            b.textContent = v;
            b.classList.add("revealed");
        } else {
            b.textContent = "?";
            b.disabled = mbTurn !== "player" || mbLock;
        }

        b.addEventListener("click", () => playerMemoryPick(i));
        gridEl.appendChild(b);
    });
}

let mbShowingSecond = null;

function playerMemoryPick(i) {
    if (mbTurn !== "player" || mbLock || mbFound.includes(i) ||
        i === mbFirst || i === mbShowingSecond) return;

    mbBotMemory[i] = mbCards[i];

    if (mbFirst === null) {
        mbFirst = i;
        drawMemoryBattle();
        return;
    }

    mbShowingSecond = i;
    drawMemoryBattle();
    mbLock = true;

    setTimeout(() => {
        if (mbCards[mbFirst] === mbCards[mbShowingSecond]) {
            mbFound.push(mbFirst, mbShowingSecond);
            mbPlayerScore++;
            mbFirst = null;
            mbShowingSecond = null;
            mbLock = false;
            updateMemoryBattleScore();

            if (mbFound.length === mbCards.length) {
                finishMemoryBattle();
                return;
            }
            $("mbStatus").textContent = "¡Encontraste una pareja! Sigue tu turno.";
        } else {
            mbFirst = null;
            mbShowingSecond = null;
            mbLock = false;
            mbTurn = "bot";
            $("mbStatus").textContent = "El bot está jugando...";
            setTimeout(botMemoryTurn, 650);
        }
        drawMemoryBattle();
    }, 700);
}

function finishMemoryBattle() {
    drawMemoryBattle();
    if (mbPlayerScore > mbBotScore) {
        $("mbStatus").textContent = "🏆 ¡Ganaste Memory Battle!";
    } else if (mbBotScore > mbPlayerScore) {
        $("mbStatus").textContent = "🤖 El bot ganó Memory Battle.";
    } else {
        $("mbStatus").textContent = "¡Empate! Los dos encontraron las mismas parejas.";
    }
}

function botMemoryTurn() {
    if (mbFound.length === mbCards.length) return finishMemoryBattle();

    const available = mbCards.map((_, i) => i).filter(i => !mbFound.includes(i));
    let a = null, b = null;

    // Primero intenta encontrar dos cartas iguales que ya recuerda.
    const remembered = {};
    available.forEach(i => {
        const v = mbBotMemory[i];
        if (v) (remembered[v] ||= []).push(i);
    });

    const pair = Object.values(remembered).find(arr => arr.length >= 2);

    if (pair) {
        [a, b] = pair.slice(0, 2);
    } else {
        a = choose(available);
        const secondOptions = available.filter(i => i !== a);
        b = choose(secondOptions);
    }

    mbBotMemory[a] = mbCards[a];
    mbBotMemory[b] = mbCards[b];
    mbFirst = a;
    mbShowingSecond = b;
    drawMemoryBattle();

    setTimeout(() => {
        if (mbCards[a] === mbCards[b]) {
            mbFound.push(a, b);
            mbBotScore++;
            updateMemoryBattleScore();
            mbFirst = null;
            mbShowingSecond = null;

            if (mbFound.length === mbCards.length) {
                finishMemoryBattle();
                return;
            }

            $("mbStatus").textContent = "El bot encontró una pareja. Sigue jugando.";
            drawMemoryBattle();
            setTimeout(botMemoryTurn, 600);
        } else {
            mbFirst = null;
            mbShowingSecond = null;
            mbTurn = "player";
            $("mbStatus").textContent = "Tu turno. ¡Busca una pareja!";
            drawMemoryBattle();
        }
    }, 850);
}

$("mbReset").addEventListener("click", resetMemoryBattle);

/* =========================================
   6. BATTLESHIP
========================================= */

const SHIP_SIZE = 6;
let playerFleet = [];
let botFleet = [];
let playerShots = [];
let botShots = [];
let shipDone = false;
let botShotTimer = null;

function randomFleet() {
    const board = Array.from({ length: SHIP_SIZE }, () => Array(SHIP_SIZE).fill(0));
    const ships = [3, 2];

    ships.forEach(size => {
        let placed = false;

        while (!placed) {
            const horizontal = Math.random() < .5;
            const r = rand(SHIP_SIZE);
            const c = rand(SHIP_SIZE);

            if (horizontal && c + size > SHIP_SIZE) continue;
            if (!horizontal && r + size > SHIP_SIZE) continue;

            const cells = [];
            for (let k = 0; k < size; k++) {
                cells.push(horizontal ? [r, c + k] : [r + k, c]);
            }

            if (cells.some(([y, x]) => board[y][x])) continue;
            cells.forEach(([y, x]) => board[y][x] = 1);
            placed = true;
        }
    });

    return board;
}

function resetBattleship() {
    clearTimeout(botShotTimer);
    playerFleet = randomFleet();
    botFleet = randomFleet();
    playerShots = Array.from({ length: SHIP_SIZE }, () => Array(SHIP_SIZE).fill(""));
    botShots = Array.from({ length: SHIP_SIZE }, () => Array(SHIP_SIZE).fill(""));
    shipDone = false;
    $("shipStatus").textContent = "¡Tu turno! Ataca una casilla del tablero del bot.";
    drawBattleship();
}

function drawShipGrid(containerId, board, shots, showShips, isBot) {
    const el = $(containerId);
    el.innerHTML = "";

    for (let r = 0; r < SHIP_SIZE; r++) {
        for (let c = 0; c < SHIP_SIZE; c++) {
            const b = document.createElement("button");
            b.className = "ship-cell";
            const shot = shots[r][c];

            if (shot === "hit") b.classList.add("hit");
            else if (shot === "miss") b.classList.add("miss");
            else if (showShips && board[r][c]) b.classList.add("ship");

            if (isBot) {
                b.disabled = shipDone || !!shot;
                b.addEventListener("click", () => playerAttack(r, c));
            } else {
                b.disabled = true;
            }
            el.appendChild(b);
        }
    }
}

function drawBattleship() {
    drawShipGrid("playerShips", playerFleet, botShots, true, false);
    drawShipGrid("botShips", botFleet, playerShots, false, true);
}

function countHits(board, shots) {
    let hits = 0;
    for (let r = 0; r < SHIP_SIZE; r++) {
        for (let c = 0; c < SHIP_SIZE; c++) {
            if (board[r][c] && shots[r][c] === "hit") hits++;
        }
    }
    return hits;
}

function playerAttack(r, c) {
    if (shipDone || playerShots[r][c]) return;

    playerShots[r][c] = botFleet[r][c] ? "hit" : "miss";
    drawBattleship();

    if (countHits(botFleet, playerShots) === 5) {
        shipDone = true;
        $("shipStatus").textContent = "🏆 ¡Hundiste todos los barcos del bot! Ganaste.";
        drawBattleship();
        return;
    }

    $("shipStatus").textContent = playerShots[r][c] === "hit"
        ? "¡Tocado! Ahora el bot juega."
        : "Agua. Ahora el bot juega.";

    botShotTimer = setTimeout(botShipAttack, 650);
}

function botShipAttack() {
    if (shipDone) return;

    const options = [];
    for (let r = 0; r < SHIP_SIZE; r++) {
        for (let c = 0; c < SHIP_SIZE; c++) {
            if (!botShots[r][c]) options.push([r, c]);
        }
    }

    if (!options.length) return;
    const [r, c] = choose(options);
    botShots[r][c] = playerFleet[r][c] ? "hit" : "miss";

    drawBattleship();

    if (countHits(playerFleet, botShots) === 5) {
        shipDone = true;
        $("shipStatus").textContent = "🤖 El bot hundió todos tus barcos. ¡Inténtalo de nuevo!";
        drawBattleship();
        return;
    }

    $("shipStatus").textContent = botShots[r][c] === "hit"
        ? "¡El bot te ha tocado un barco! Tu turno."
        : "El bot falló. ¡Tu turno!";
}

$("shipReset").addEventListener("click", resetBattleship);

/* =========================================
   7. GUESS THE NUMBER
========================================= */

let secretNumber = 0;
let guessCount = 0;
let guessDone = false;

function resetGuess() {
    secretNumber = rand(100) + 1;
    guessCount = 0;
    guessDone = false;
    $("guessStatus").textContent = "El bot ha elegido un número del 1 al 100.";
    $("guessHint").textContent = "¿Cuál será?";
    $("guessAttempts").textContent = "Intentos: 0";
    $("guessInput").value = "";
    $("guessInput").disabled = false;
    $("guessForm").querySelector("button").disabled = false;
}

$("guessForm").addEventListener("submit", e => {
    e.preventDefault();
    if (guessDone) return;

    const value = Number($("guessInput").value);
    if (!Number.isInteger(value) || value < 1 || value > 100) {
        $("guessHint").textContent = "Escribe un número entero entre 1 y 100.";
        return;
    }

    guessCount++;
    $("guessAttempts").textContent = `Intentos: ${guessCount}`;

    if (value === secretNumber) {
        guessDone = true;
        $("guessStatus").textContent = "🎉 ¡Lo adivinaste! ¡Ganaste!";
        $("guessHint").textContent = `El número secreto era ${secretNumber}.`;
        $("guessInput").disabled = true;
        $("guessForm").querySelector("button").disabled = true;
    } else if (value < secretNumber) {
        $("guessHint").textContent = "⬆️ ¡Más alto! Prueba con un número mayor.";
    } else {
        $("guessHint").textContent = "⬇️ ¡Más bajo! Prueba con un número menor.";
    }

    $("guessInput").value = "";
    $("guessInput").focus();
});

$("guessReset").addEventListener("click", resetGuess);

/* =========================================
   CONTROLES DEL TECLADO
========================================= */

document.addEventListener("keydown", e => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;

    const map = {
        ArrowUp: "up", ArrowDown: "down",
        ArrowLeft: "left", ArrowRight: "right",
        w: "up", s: "down", a: "left", d: "right"
    };

    const d = map[e.key] || map[e.key.toLowerCase()];
    if (!d) return;

    if ($("pacman").classList.contains("active")) {
        e.preventDefault();
        setPacDir(d);
    }

    if ($("snake").classList.contains("active")) {
        e.preventDefault();
        changeSnake(d);
    }
});

/* =========================================
   INICIALIZAR
========================================= */

resetPac();
resetSnake();
newSol();
memoryReset();
tttReset();
