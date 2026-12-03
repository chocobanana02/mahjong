function tsumo() {
    if (cpuBusy || gameEnded ||
        pendingRon !== null ||
        pendingCall !== null) {
        return;
    }

    if (hand.length === 13 - melds.length * 3 &&
        wall.length > 0) {

        if (!playerRiichi) {
            playerPassedRon = false;
        }

        hand.push(drawTile());
        recordRoundDraw(null);
        playSound("draw", "自分：ツモ");
        showHand();

        console.log(wall.length);
    }
}

function discardTile(i) {
    if (cpuBusy || gameEnded ||
        pendingRon !== null ||
        pendingCall !== null) {
        return;
    }

    if (hand.length !== 14 - melds.length * 3) {
        return;
    }

    if (isCallForbidden(hand[i])) {
        return;
    }

    if (playerRiichi && i !== hand.length - 1) {
        return;
    }

    let declaringRiichi = riichiChoices.length > 0;

    if (declaringRiichi && !riichiChoices.includes(i)) {
        return;
    }

    riichiChoices = [];
    callForbiddenTile = null;

    let tile = hand.splice(i, 1)[0];
    discard.push(tile);
    recordRoundDiscard(null);

    playSound(
        "discard",
        "自分：" + getTileLabel(tile) + "を打牌"
    );

    sortHand();

    document.getElementById("discard").textContent =
        tilesToText(discard);

    let cpuWon = checkCpuRon(tile, null);

    if (declaringRiichi) {
        if (!cpuWon) {
            playerRiichi = true;
            recordRoundRiichi(null);

            playSound("riichi", "自分：リーチ！");

            playerScore -= 1000;
            riichiPool += 1000;

            document.getElementById("riichiStatus").textContent =
                "リーチ中！";

            showScores();

        } else {
            document.getElementById("riichiStatus").textContent = "";
        }
    }

    showHand();

    if (cpuWon) {
        return;
    }

    resolveDiscardCalls(tile, null);

    cpuTurns();
    showCPU();
}

function winTsumo() {
    if (cpuBusy ||
        gameEnded ||
        pendingRon !== null ||
        pendingCall !== null ||
        callForbiddenTile !== null) {

        return;
    }

    if (!isPlayerWinningHand(hand, melds)) {
        alert("まだアガれません！");
        return;
    }

    let context = getYakuContext(
        null, true, hand[hand.length - 1]
    );

    if (!hasWinningYaku(hand, melds, context)) {
        alert("役がないためアガれません！");
        return;
    }

    gameEnded = true;

    playSound("win", "自分：ツモ和了！");

    showAnkanOptions();

    document.getElementById("result").textContent =
        "ツモ！！ 対局終了！";

    showYaku(hand, melds, context);
}

function offerPlayerRon(tile, cpu) {
    let waits = getPlayerWaits(hand);

    if (!waits.includes(tile)) {
        return;
    }

    let context = getYakuContext(
        null, false, tile
    );

    // 役なしの待ち牌も見逃しとして扱う
    if (!hasWinningYaku(
        hand.concat(tile), melds, context
    )) {
        playerPassedRon = true;
        return;
    }

    // 捨て牌によるフリテン
    let furiten = waits.some(function(t) {
        return discard.includes(t);
    });

    if (furiten || playerPassedRon) {
        return;
    }

    pendingRon = {
        tile: tile,
        cpu: cpu
    };

    document.getElementById("ronArea").hidden = false;

    playSound("notice", "ロンできます！");

    document.getElementById("ronMessage").textContent =
        cpu.name + "の" +
        getTileLabel(tile) + "でロンできます！";
}

function winRon() {
    if (pendingRon === null || gameEnded) {
        return;
    }

    hand.push(pendingRon.tile);
    sortHand();
    showHand();

    gameEnded = true;
    playSound("win", "自分：ロン！");

    document.getElementById("result").textContent =
        pendingRon.cpu.name + "からロン和了しました！";
    showYaku(
        hand,
        melds,
        getYakuContext(
            null, false, pendingRon.tile
        )
    );

    pendingRon = null;
    document.getElementById("ronArea").hidden = true;
}

function skipRon() {
    if (pendingRon === null || gameEnded) {
        return;
    }

    playerPassedRon = true;

    let tile = pendingRon.tile;
    let cpu = pendingRon.cpu;

    if (pendingRon.declaringRiichi) {
        finishCpuRiichi(cpu);
    }

    pendingRon = null;

    document.getElementById("ronArea").hidden = true;

    resolveDiscardCalls(tile, cpu);

    cpuTurns();
    showCPU();
}

function toggleRiichi() {
    if (cpuBusy || gameEnded ||
        pendingRon !== null ||
        pendingCall !== null ||
        playerRiichi ||
        !isPlayerMenzen() ||
        hand.length !== 14 - melds.length * 3) {

        return;
    }

    if (playerScore < 1000) {
        alert("持ち点が足りません！");
        return;
    }

    if (wall.length < 4) {
        alert("残りの牌が少ないためリーチできません！");
        return;
    }

    if (riichiChoices.length > 0) {
        riichiChoices = [];

        document.getElementById("riichiStatus").textContent = "";

        showHand();
        return;
    }

    let options = getPlayerRiichiDiscards(hand);

    if (options.length === 0) {
        alert("リーチできません！");
        return;
    }

    for (let option of options) {
        riichiChoices.push(option.index);
    }

    document.getElementById("riichiStatus").textContent =
        "リーチする牌を選んでください";

    showHand();
}
