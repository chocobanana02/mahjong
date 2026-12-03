function canPon(tiles, tile) {
    return tiles.filter(function (t) {
        return t === tile;
    }).length >= 2;
}
function canOpenKan(tiles, tile) {
    return tiles.filter(function (t) {
        return t === tile;
    }).length === 3;
}
function getChiOptions(tiles, tile) {
    let result = [];
    let number = Number(tile[0]);
    let suit = tile[1];

    if (suit === "z") {
        return result;
    }

    let patterns = [
        [number - 2, number - 1],
        [number - 1, number + 1],
        [number + 1, number + 2]
    ];

    for (let pattern of patterns) {

        if (pattern[0] < 1 || pattern[1] > 9) {
            continue;
        }

        let first = pattern[0] + suit;
        let second = pattern[1] + suit;

        if (tiles.includes(first) &&
            tiles.includes(second)) {

            result.push([first, second]);
        }
    }

    return result;
}
function getCallOptions(
    tiles, tile, isKamicha, riichi = false
) {
    if (riichi) {
        return {
            pon: false,
            kan: false,
            chi: []
        };
    }

    return {
        pon: canPon(tiles, tile),
        kan: canOpenKan(tiles, tile),
        chi: isKamicha
            ? getChiOptions(tiles, tile)
            : []
    };
}
function offerPlayerCall(tile, cpu, allowChi = true) {
    if (gameEnded || playerRiichi ||
        pendingRon !== null ||
        pendingCall !== null ||
        wall.length === 0 ||
        melds.length >= 4 ||
        hand.length !== 13 - melds.length * 3) {

        return false;
    }

    let isKamicha = cpu === cpus[cpus.length - 1];

    let options = getCallOptions(
        hand, tile, isKamicha, playerRiichi
    );

    options.kan = options.kan && canDrawRinshan();
    if (!allowChi) {
        options.chi = [];
    }

    options.chi = options.chi.filter(function (usedTiles) {
        let rest = removeTiles(hand, usedTiles);

        let forbidden = getCallForbiddenTiles(
            "chi", tile, usedTiles
        );

        return rest !== null && rest.some(function (t) {
            return !forbidden.includes(t);
        });
    });

    if (!options.pon &&
        !options.kan &&
        options.chi.length === 0) {

        return false;
    }

    pendingCall = {
        tile: tile,
        cpu: cpu,
        pon: options.pon,
        kan: options.kan,
        chi: options.chi
    };

    document.getElementById("ponMessage").textContent =
        cpu.name + "の" +
        getTileLabel(tile) + "を鳴けます！";

    document.getElementById("ponButton").hidden =
        !options.pon;

    document.getElementById("kanButton").hidden =
        !options.kan;

    let area = document.getElementById("chiOptions");
    area.textContent = "";

    for (let i = 0; i < options.chi.length; i++) {
        let button = document.createElement("button");

        let group = options.chi[i].concat(tile).sort();

        button.textContent =
            "チー：" + tilesToText(group);

        button.onclick = function () {
            playerChi(i);
        };

        area.appendChild(button);
    }

    document.getElementById("ponArea").hidden = false;

    playSound("notice", "鳴ける牌があります！");

    return true;
}
function playerPon() {
    if (pendingCall === null ||
        !pendingCall.pon ||
        gameEnded) {
        return;
    }

    let tile = pendingCall.tile;

    finishPlayerCall("pon", [tile, tile]);
}
function skipPon() {
    if (pendingCall === null || gameEnded) {
        return;
    }

    let tile = pendingCall.tile;
    let cpu = pendingCall.cpu;

    pendingCall = null;

    document.getElementById("ponArea").hidden = true;

    let option = findCpuPon(tile, cpu);

    if (option === null) {
        option = findCpuChi(tile, cpu);
    }

    if (option !== null) {
        performCpuCall(option);
    }

    cpuTurns();
    showCPU();
}
function finishPlayerCall(type, usedTiles) {
    if (pendingCall === null || gameEnded) {
        return;
    }

    let tile = pendingCall.tile;
    let cpu = pendingCall.cpu;

    let rest = removeTiles(hand, usedTiles);

    if (rest === null) {
        return;
    }

    hand = rest;

    melds.push({
        type: type,
        tiles: usedTiles.concat(tile).sort(),
        from: cpu.name,
        calledTile: tile
    });

    recordRoundCall();

    callForbiddenTile = tile;
    pendingCall = null;

    document.getElementById("ponArea").hidden = true;

    cpuNextIndex = 0;

    sortHand();
    showHand();
    showCPU();
    playSound(
        "call",
        type === "chi" ? "自分：チー！" : "自分：ポン！"
    );
}
function playerChi(index) {
    if (pendingCall === null || gameEnded) {
        return;
    }

    let option = pendingCall.chi[index];

    if (!option) {
        return;
    }

    finishPlayerCall("chi", option);
}
function getCallForbiddenTiles(type, tile, usedTiles) {
    let forbidden = [tile];

    if (type === "chi") {
        let number = Number(tile[0]);

        let numbers = usedTiles.map(function (t) {
            return Number(t[0]);
        });

        if (numbers.every(n => n > number) &&
            number + 3 <= 9) {

            forbidden.push((number + 3) + tile[1]);
        }

        if (numbers.every(n => n < number) &&
            number - 3 >= 1) {

            forbidden.push((number - 3) + tile[1]);
        }
    }

    return forbidden;
}
function isCallForbidden(tile) {
    if (callForbiddenTile === null) {
        return false;
    }

    let lastMeld = melds[melds.length - 1];

    let usedTiles = removeTiles(
        lastMeld.tiles, [lastMeld.calledTile]
    );

    let forbidden = getCallForbiddenTiles(
        lastMeld.type,
        lastMeld.calledTile,
        usedTiles
    );

    return forbidden.includes(tile);
}
function playerOpenKan() {
    if (pendingCall === null ||
        !pendingCall.kan ||
        gameEnded ||
        !canDrawRinshan()) {

        return;
    }

    let tile = pendingCall.tile;
    let cpu = pendingCall.cpu;

    let rest = removeTiles(
        hand, [tile, tile, tile]
    );

    if (rest === null) {
        return;
    }

    let rinshanTile = drawRinshanTile();

    hand = rest;

    melds.push({
        type: "openKan",
        tiles: [tile, tile, tile, tile],
        from: cpu.name,
        calledTile: tile
    });

    sortHand();

    hand.push(rinshanTile);
    recordRoundCall();
    recordRoundDraw(null, "rinshan");

    playerPassedRon = false;
    callForbiddenTile = null;
    pendingCall = null;

    document.getElementById("ponArea").hidden = true;

    cpuNextIndex = 0;
    playSound("kan", "自分：大明槓！");
    showDora();
    showHand();
    showCPU();
}
function getClosedKanOptions(tiles) {
    let result = [];

    for (let tile of getAllTileTypes()) {
        let count = tiles.filter(function (t) {
            return t === tile;
        }).length;

        if (count === 4) {
            result.push(tile);
        }
    }

    return result;
}
function getPlayerAnkanOptions() {
    if (cpuBusy || gameEnded ||
        pendingRon !== null ||
        pendingCall !== null ||
        callForbiddenTile !== null ||
        riichiChoices.length > 0 ||
        playerRiichi ||
        melds.length >= 4 ||
        !canDrawRinshan()) {

        return [];
    }

    if (hand.length !== 14 - melds.length * 3) {
        return [];
    }

    return getClosedKanOptions(hand);
}
function playerAnkan(tile) {
    let options = getPlayerAnkanOptions();

    if (!options.includes(tile)) {
        return;
    }

    let rest = removeTiles(
        hand, [tile, tile, tile, tile]
    );

    if (rest === null) {
        return;
    }

    let rinshanTile = drawRinshanTile();

    if (rinshanTile === null) {
        return;
    }

    hand = rest;

    melds.push({
        type: "closedKan",
        tiles: [tile, tile, tile, tile],
        from: null,
        calledTile: null
    });

    sortHand();

    hand.push(rinshanTile);
    recordRoundCall();
    recordRoundDraw(null, "rinshan");

    playerPassedRon = false;
    playSound("kan", "自分：暗槓！");
    showDora();
    showHand();
    showCPU();
}
function getPlayerKakanOptions() {
    let result = [];

    if (cpuBusy || gameEnded ||
        pendingRon !== null ||
        pendingCall !== null ||
        callForbiddenTile !== null ||
        riichiChoices.length > 0 ||
        playerRiichi ||
        !canDrawRinshan() ||
        hand.length !== 14 - melds.length * 3) {

        return result;
    }

    for (let i = 0; i < melds.length; i++) {
        let meld = melds[i];

        if (meld.type === "pon" &&
            hand.includes(meld.tiles[0])) {

            result.push(i);
        }
    }

    return result;
}
function playerKakan(index) {
    if (!getPlayerKakanOptions().includes(index)) {
        return;
    }

    let meld = melds[index];
    let tile = meld.tiles[0];

    let rest = removeTiles(hand, [tile]);

    if (rest === null) {
        return;
    }

    // 槍槓の判定
    if (checkCpuRon(tile, null, true)) {
        document.getElementById("result").textContent +=
            "（槍槓）";

        showHand();
        return;
    }

    // 嶺上牌を引く
    let rinshanTile = drawRinshanTile();

    if (rinshanTile === null) {
        return;
    }

    hand = rest;

    // ポンした面子をカンに変更
    meld.type = "addedKan";
    meld.tiles.push(tile);

    sortHand();

    hand.push(rinshanTile);
    recordRoundCall();
    recordRoundDraw(null, "rinshan");

    playerPassedRon = false;
    playSound("kan", "自分：加槓！");
    showDora();
    showHand();
    showCPU();
}