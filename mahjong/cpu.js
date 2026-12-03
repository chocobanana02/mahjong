function dealCPU() {
    for (let i = 0; i < 3; i++) {
        cpus[i].hand = [];
        cpus[i].discard = [];
        cpus[i].melds = [];
        cpus[i].score = 25000;
        cpus[i].riichi = false;

        for (let j = 1; j <= 13; j++) {
            cpus[i].hand.push(drawTile());
        }
    }
}
function cpuTurn(cpu, needsDraw = true) {
    if (needsDraw) {
        if (wall.length === 0) {
            return;
        }

        cpu.hand.push(drawTile());
        recordRoundDraw(cpu);
        playSound("draw", cpu.name + "：ツモ");

        scheduleCpuStep(function () {
            cpuTurn(cpu, false);
        }, 500);

        return;
    }

    if (hasWinningYaku(
        cpu.hand,
        cpu.melds,
        getYakuContext(
            cpu, true, cpu.hand[cpu.hand.length - 1]
        )
    )) {
        gameEnded = true;

        playSound("win", cpu.name + "：ツモ和了！");

        document.getElementById("result").textContent =
            cpu.name + "がツモ和了しました！";
        showYaku(
            cpu.hand,
            cpu.melds,
            getYakuContext(
                cpu, true, cpu.hand[cpu.hand.length - 1]
            )
        );

        return;
    }

    let number;
    let declaringRiichi = false;

    if (cpu.riichi) {
        number = cpu.hand.length - 1;

    } else {
        number = chooseCpuDiscard(cpu);

        let rest = cpu.hand.slice();
        rest.splice(number, 1);

        if (cpu.melds.length === 0 &&
            cpu.score >= 1000 &&
            wall.length >= 4 &&
            isTenpai(rest)) {

            declaringRiichi = true;
        }
    }

    cpuDiscard(cpu, number, declaringRiichi);
}
function cpuTurns() {
    if (cpuTimer !== null) {
        return;
    }

    if (gameEnded ||
        pendingRon !== null ||
        pendingCall !== null) {

        setCpuBusy(false);
        showHand();
        return;
    }

    if (cpuNextIndex < cpus.length &&
        wall.length > 0) {

        let cpu = cpus[cpuNextIndex];
        cpuNextIndex++;

        scheduleCpuStep(function () {
            cpuTurn(cpu);
        }, 400);

        return;
    }

    cpuNextIndex = 0;

    setCpuBusy(false);

    if (wall.length === 0) {
        gameEnded = true;

        document.getElementById("result").textContent =
            "流局しました！";

        addGameLog("流局しました！");

    } else {
        playSound("turn", "自分の番です！");
    }

    showHand();
}
function finishCpuRiichi(cpu) {
    cpu.riichi = true;
    recordRoundRiichi(cpu);
    playSound("riichi", cpu.name + "：リーチ！");
    cpu.score -= 1000;
    riichiPool += 1000;

    showScores();
}
function getVisibleTiles() {
    let visible = discard.slice();

    for (let cpu of cpus) {
        visible = visible.concat(cpu.discard);
    }

    let allMelds = melds.slice();

    for (let cpu of cpus) {
        allMelds = allMelds.concat(cpu.melds);
    }

    for (let meld of allMelds) {
        let exposed = meld.tiles.slice();

        let index = exposed.indexOf(meld.calledTile);

        if (index !== -1) {
            exposed.splice(index, 1);
        }

        visible = visible.concat(exposed);
    }

    return visible.concat(getDoraIndicators());
}
function getSafeDiscardIndices(tiles, riichiDiscards) {
    let result = [];

    for (let i = 0; i < tiles.length; i++) {
        let safe = riichiDiscards.every(function (discards) {
            return discards.includes(tiles[i]);
        });

        if (safe) {
            result.push(i);
        }
    }

    return result;
}
function checkCpuRon(
    tile, discarder, chankan = false
) {
    for (let cpu of cpus) {
        if (cpu === discarder) {
            continue;
        }

        let waits = getPlayerWaits(
            cpu.hand, cpu.melds
        );

        if (!waits.includes(tile)) {
            continue;
        }

        let testHand = cpu.hand.concat(tile);

        let context = getYakuContext(
            cpu, false, tile, chankan
        );

        let state = getRoundEvents(cpu);

        // 役なしの待ち牌
        if (!hasWinningYaku(
            testHand, cpu.melds, context
        )) {
            state.passedRon = true;
            continue;
        }

        // フリテン判定
        let furiten = waits.some(function (t) {
            return cpu.discard.includes(t);
        });

        if (furiten || state.passedRon) {
            continue;
        }

        // ロン和了
        gameEnded = true;

        playSound("win", cpu.name + "：ロン！");

        document.getElementById("result").textContent =
            cpu.name + "がロン和了しました！";

        showYaku(
            testHand,
            cpu.melds,
            context
        );

        return true;
    }

    return false;
}
function chooseOpenCpuDiscard(
    tiles, fixedMelds, allowedIndices = null
) {
    let best = Infinity;
    let candidates = [];

    for (let i = 0; i < tiles.length; i++) {
        if (allowedIndices !== null &&
            !allowedIndices.includes(i)) {
            continue;
        }

        let rest = tiles.slice();
        rest.splice(i, 1);

        let shanten = getShanten(rest, fixedMelds);

        if (shanten < best) {
            best = shanten;
            candidates = [i];

        } else if (shanten === best) {
            candidates.push(i);
        }
    }

    if (candidates.length === 0) {
        return -1;
    }

    return candidates[
        Math.floor(Math.random() * candidates.length)
    ];
}
function findCpuPon(tile, discarder) {
    if (gameEnded || wall.length === 0) {
        return null;
    }

    if (!["5z", "6z", "7z"].includes(tile)) {
        return null;
    }

    let start = discarder === null
        ? 0
        : cpus.indexOf(discarder) + 1;

    let order = cpus.slice(start)
        .concat(cpus.slice(0, start));

    for (let cpu of order) {
        if (cpu === discarder ||
            cpu.riichi ||
            cpu.melds.length >= 4 ||
            cpu.hand.length !== 13 - cpu.melds.length * 3) {
            continue;
        }

        let before = getShanten(cpu.hand, cpu.melds);

        // 大明槓の判定
        if (canOpenKan(cpu.hand, tile) &&
            canDrawRinshan()) {

            let rest = removeTiles(
                cpu.hand, [tile, tile, tile]
            );

            let newMeld = {
                type: "openKan",
                tiles: [tile, tile, tile, tile],
                from: discarder
                    ? discarder.name
                    : "プレイヤー",
                calledTile: tile
            };

            let newMelds = cpu.melds.concat(newMeld);

            if (getShanten(rest, newMelds) <= before) {
                return {
                    cpu: cpu,
                    hand: rest,
                    meld: newMeld
                };
            }
        }

        // ポンの判定
        if (!canPon(cpu.hand, tile)) {
            continue;
        }

        let rest = removeTiles(cpu.hand, [tile, tile]);

        let newMeld = {
            type: "pon",
            tiles: [tile, tile, tile],
            from: discarder
                ? discarder.name
                : "プレイヤー",
            calledTile: tile
        };

        let newMelds = cpu.melds.concat(newMeld);
        let allowed = [];

        for (let i = 0; i < rest.length; i++) {
            if (rest[i] !== tile) {
                allowed.push(i);
            }
        }

        let index = chooseOpenCpuDiscard(
            rest, newMelds, allowed
        );

        if (index === -1) {
            continue;
        }

        let afterHand = rest.slice();
        afterHand.splice(index, 1);

        let after = getShanten(afterHand, newMelds);

        if (after < before) {
            return {
                cpu: cpu,
                hand: rest,
                meld: newMeld,
                index: index
            };
        }
    }

    return null;
}
function cpuDiscard(cpu, number, declaringRiichi = false) {
    let tile = cpu.hand.splice(number, 1)[0];
    cpu.discard.push(tile);
    recordRoundDiscard(cpu);

    playSound(
        "discard",
        cpu.name + "：" + getTileLabel(tile) + "を打牌"
    );

    if (checkCpuRon(tile, cpu)) {
        return;
    }

    offerPlayerRon(tile, cpu);

    if (declaringRiichi) {
        if (pendingRon !== null) {
            pendingRon.declaringRiichi = true;
        } else {
            finishCpuRiichi(cpu);
        }
    }

    if (pendingRon === null) {
        resolveDiscardCalls(tile, cpu);
    }
}
function performCpuCall(option) {
    scheduleCpuStep(function () {
        let cpu = option.cpu;

        if (option.meld.type === "openKan" &&
            !canDrawRinshan()) {
            return;
        }

        cpu.hand = option.hand;
        cpu.melds.push(option.meld);

        recordRoundCall();

        cpuNextIndex = cpus.indexOf(cpu) + 1;

        if (option.meld.type === "openKan") {
            playSound("kan", cpu.name + "：カン！");

            cpu.hand.push(drawRinshanTile());

            recordRoundDraw(cpu, "rinshan");

            showDora();

            scheduleCpuStep(function () {
                cpuTurn(cpu, false);
            }, 500);

        } else {
            let label = option.meld.type === "chi"
                ? "チー"
                : "ポン";

            playSound(
                "call", cpu.name + "：" + label + "！"
            );

            scheduleCpuStep(function () {
                cpuDiscard(cpu, option.index);
            }, 500);
        }

    }, 400);
}
function resolveDiscardCalls(tile, discarder) {
    if (gameEnded ||
        pendingRon !== null ||
        pendingCall !== null) {
        return;
    }

    let option = findCpuPon(tile, discarder);

    if (discarder !== null) {
        if (offerPlayerCall(
            tile, discarder, option === null
        )) {
            return;
        }
    }

    if (option === null) {
        option = findCpuChi(tile, discarder);
    }

    if (option !== null) {
        performCpuCall(option);
    }
}
function findCpuChi(tile, discarder) {
    if (gameEnded || wall.length === 0) {
        return null;
    }

    let nextIndex = discarder === null
        ? 0
        : cpus.indexOf(discarder) + 1;

    let cpu = cpus[nextIndex];

    if (!cpu ||
        cpu.riichi ||
        cpu.melds.length >= 4 ||
        cpu.hand.length !== 13 - cpu.melds.length * 3) {
        return null;
    }

    let hasYaku = cpu.melds.some(function (meld) {
        return meld.type !== "chi" &&
            ["5z", "6z", "7z"].includes(meld.tiles[0]);
    });

    if (!hasYaku) {
        return null;
    }

    let before = getShanten(cpu.hand, cpu.melds);
    let options = getChiOptions(cpu.hand, tile);
    let best = before;
    let result = null;

    for (let usedTiles of options) {
        let rest = removeTiles(cpu.hand, usedTiles);

        let newMeld = {
            type: "chi",
            tiles: usedTiles.concat(tile).sort(),
            from: discarder
                ? discarder.name
                : "プレイヤー",
            calledTile: tile
        };

        let newMelds = cpu.melds.concat(newMeld);

        let forbidden = getCallForbiddenTiles(
            "chi", tile, usedTiles
        );

        let allowed = [];

        for (let i = 0; i < rest.length; i++) {
            if (!forbidden.includes(rest[i])) {
                allowed.push(i);
            }
        }

        let index = chooseOpenCpuDiscard(
            rest, newMelds, allowed
        );

        if (index === -1) {
            continue;
        }

        let afterHand = rest.slice();
        afterHand.splice(index, 1);

        let after = getShanten(afterHand, newMelds);

        if (after < best) {
            best = after;

            result = {
                cpu: cpu,
                hand: rest,
                meld: newMeld,
                index: index
            };
        }
    }

    return result;
}
function chooseCpuDiscard(cpu) {
    let riichiDiscards = [];

    if (playerRiichi) {
        riichiDiscards.push(discard);
    }

    for (let opponent of cpus) {
        if (opponent !== cpu && opponent.riichi) {
            riichiDiscards.push(opponent.discard);
        }
    }

    let allowed = null;

    if (riichiDiscards.length > 0) {
        let safe = getSafeDiscardIndices(
            cpu.hand, riichiDiscards
        );

        if (safe.length > 0) {
            allowed = safe;
        }
    }

    if (cpu.melds.length > 0) {
        return chooseOpenCpuDiscard(
            cpu.hand, cpu.melds, allowed
        );
    }

    return chooseBestDiscard(
        cpu.hand, getVisibleTiles(), allowed
    );
}
function setCpuBusy(value) {
    cpuBusy = value;

    document.getElementById("cpuThinking").hidden =
        !value;
}
function cancelCpuSteps() {
    clearTimeout(cpuTimer);

    cpuTimer = null;

    setCpuBusy(false);
}
function scheduleCpuStep(action, delay) {
    setCpuBusy(true);

    cpuTimer = setTimeout(function () {
        cpuTimer = null;

        action();

        showCPU();
        cpuTurns();

    }, delay * settings.cpuDelay);
}