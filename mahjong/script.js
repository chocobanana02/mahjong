let deadWall = [];
let playerPassedRon = false;
let playerScore = 25000;
let riichiPool = 0;
let playerRiichi = false;
let riichiChoices = [];
let pendingRon = null;
let cpuNextIndex = 0;
let gameEnded = false;
let cpus = [
    {
        name: "西園寺悠正",
        score: 25000,
        hand: [],
        discard: []
    },
    {
        name: "御影黎",
        score: 25000,
        hand: [],
        discard: []
    },
    {
        name: "結城紡久",
        score: 25000,
        hand: [],
        discard: []
    }
];
let discard = [];
let wall = [];
let hand = [];
let melds = [];
let pendingCall = null;
let callForbiddenTile = null;
let kanCount = 0;
let cpuBusy = false;
let cpuTimer = null;

function startGame() {
    document.getElementById("yakuArea").textContent = "";
    closeSettings();
    cancelCpuSteps();
    resetSound();
    kanCount = 0;
    pendingCall = null;
    callForbiddenTile = null;
    document.getElementById("ponArea").hidden = true;
    playerPassedRon = false;
    playerScore = 25000;
    riichiPool = 0;
    showScores();
    playerRiichi = false;
    riichiChoices = [];
    document.getElementById("riichiStatus").textContent = "";
    pendingRon = null;
    cpuNextIndex = 0;
    document.getElementById("ronArea").hidden = true;
    gameEnded = false;
    document.getElementById("result").textContent = "";
    createWall();
    createDeadWall();
    showDora();
    hand = [];
    discard = [];
    melds = [];
    document.getElementById("discard").textContent = "";

    for (let i = 1; i <= 13; i++) {
        hand.push(drawTile());
    }

    dealCPU();
    resetRoundEvents();
    showCPU();

    document.getElementById("home").hidden = true;
    document.getElementById("game").hidden = false;
    sortHand();
    showHand();

    console.log(wall.length);
    console.log("CPUのデータ", cpus);
    playSound("turn", "対局開始！ 自分の番です！");
}
function backHome() {
    cancelCpuSteps();
    resetSound();

    document.getElementById("home").hidden = false;
    document.getElementById("game").hidden = true;
}