let playerEvents = createRoundEvents();
let roundInterrupted = false;

function createRoundEvents() {
    return {
        ippatsu: false,
        doubleRiichi: false,
        drawKind: null,
        passedRon: false
    };
}

function resetRoundEvents() {
    playerEvents = createRoundEvents();

    roundInterrupted = false;

    for (let cpu of cpus) {
        cpu.roundEvents = createRoundEvents();
    }
}

function getRoundEvents(cpu) {
    return cpu === null
        ? playerEvents
        : cpu.roundEvents;
}

function recordRoundDraw(cpu, kind = "normal") {
    let state = getRoundEvents(cpu);

    state.drawKind = kind;

    if (cpu === null) {
        if (!playerRiichi) {
            playerPassedRon = false;
        }

    } else {
        if (!cpu.riichi) {
            state.passedRon = false;
        }
    }
}

function recordRoundDiscard(cpu) {
    let state = getRoundEvents(cpu);

    state.ippatsu = false;
    state.drawKind = null;
}

function recordRoundRiichi(cpu) {
    let state = getRoundEvents(cpu);

    let river = cpu === null
        ? discard
        : cpu.discard;

    state.ippatsu = true;

    state.doubleRiichi =
        river.length === 1 && !roundInterrupted;
}

function recordRoundCall() {
    roundInterrupted = true;

    playerEvents.ippatsu = false;

    for (let cpu of cpus) {
        cpu.roundEvents.ippatsu = false;
    }
}