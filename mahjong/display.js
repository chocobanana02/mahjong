function showHand() {
    showShanten();
    showMelds();
    showAnkanOptions();

    let area = document.getElementById("hand");
    area.textContent = "";

    for (let i = 0; i < hand.length; i++) {
        let button = document.createElement("button");
        button.textContent = getTileLabel(hand[i]);
        button.className = "tile-button";

        button.onclick = function () {
            discardTile(i);
        };

        if (riichiChoices.length > 0 &&
            !riichiChoices.includes(i)) {
            button.disabled = true;
        }

        if (playerRiichi && i !== hand.length - 1) {
            button.disabled = true;
        }
        if (isCallForbidden(hand[i])) {
            button.disabled = true;
        }
        area.appendChild(button);
    }
}
function showCPU() {
    let area = document.getElementById("cpuArea");
    area.textContent = "";

    for (let cpu of cpus) {
        let text = document.createElement("p");

        let status = "";

        if (cpu.riichi) {
            status = "【リーチ中】";
        }

        let meldText = [];

        for (let meld of cpu.melds) {
            meldText.push(
                "[" + tilesToText(meld.tiles) + "]"
            );
        }

        text.textContent =
            cpu.name + "：" +
            cpu.score + "点 " +
            status +
            " / 捨て牌：" +
            tilesToText(cpu.discard) +
            " / 副露：" +
            (meldText.join(" ") || "なし");

        area.appendChild(text);
    }
}
function showScores() {
    document.getElementById("playerScore").textContent =
        "持ち点：" + playerScore + "点";

    document.getElementById("riichiPool").textContent =
        "供託：" + (riichiPool / 1000) + "本";
}
function showWallCount() {
    document.getElementById("wallCount").textContent =
        "残り：" + wall.length + "枚";
}
function showDora() {
    let indicators = getDoraIndicators();

    let doras = indicators.map(function (tile) {
        return getDora(tile);
    });

    document.getElementById("doraArea").textContent =
        "ドラ表示牌：" + tilesToText(indicators) +
        " / ドラ：" + tilesToText(doras);
}
function showShanten() {
    let shanten = getShanten(hand, melds);
    let text = "";

    if (shanten === -1) {
        text = "和了形完成！";
    } else if (shanten === 0) {
        text = "テンパイ！";
    } else {
        text = shanten + "向聴";
    }

    document.getElementById("shantenStatus").textContent =
        "現在：" + text;
}
function showMelds() {
    let area = document.getElementById("meldArea");
    area.textContent = "";

    if (melds.length === 0) {
        area.textContent = "副露なし";
        return;
    }

    for (let meld of melds) {
        let group = document.createElement("div");
        group.className = "meld-group";

        for (let i = 0; i < meld.tiles.length; i++) {
            let element = document.createElement("span");

            element.textContent =
                getTileLabel(meld.tiles[i]);

            element.className = "meld-tile";

            if (meld.type === "closedKan" &&
                (i === 0 || i === 3)) {

                element.textContent = "";
                element.className += " meld-back";
            }

            group.appendChild(element);
        }

        area.appendChild(group);
    }
}
function showAnkanOptions() {
    let area = document.getElementById("ankanArea");

    area.textContent = "";

    let ankanOptions = getPlayerAnkanOptions();
    let kakanOptions = getPlayerKakanOptions();

    area.hidden =
        ankanOptions.length === 0 &&
        kakanOptions.length === 0;

    for (let tile of ankanOptions) {
        let button = document.createElement("button");

        button.textContent =
            "暗槓：" + getTileLabel(tile);

        button.onclick = function () {
            playerAnkan(tile);
        };

        area.appendChild(button);
    }

    for (let index of kakanOptions) {
        let button = document.createElement("button");

        button.textContent =
            "加槓：" +
            getTileLabel(melds[index].tiles[0]);

        button.onclick = function () {
            playerKakan(index);
        };

        area.appendChild(button);
    }
}
function showYaku(tiles, fixedMelds, context) {
    let yakus = getYaku(tiles, fixedMelds, context);

    let area = document.getElementById("yakuArea");

    area.textContent = "";

    if (yakus.length === 0) {
        area.textContent = "実装済みの役なし";
        return;
    }

    if (context.riichi &&
        context.uraDoraIndicators?.length > 0 &&
        !yakus.some(yaku => yaku.yakuman)) {

        let indicators = context.uraDoraIndicators;

        let doras = indicators.map(function (tile) {
            return getDora(tile);
        });

        let text = document.createElement("p");

        text.textContent =
            "裏ドラ表示牌：" +
            tilesToText(indicators) +
            " / 裏ドラ：" +
            tilesToText(doras);

        area.appendChild(text);
    }
    let totalHan = 0;
    let totalYakuman = 0;

    for (let yaku of yakus) {
        let text = document.createElement("p");

        if (yaku.yakuman) {
            text.textContent = yaku.name + "：" +
                (yaku.yakuman === 1
                    ? "役満"
                    : yaku.yakuman + "倍役満");
            totalYakuman += yaku.yakuman;

        } else {
            text.textContent =
                yaku.name + "：" + yaku.han + "翻";

            totalHan += yaku.han;
        }

        area.appendChild(text);
    }

    let total = document.createElement("h3");

    total.textContent = totalYakuman > 0
        ? "合計：" + totalYakuman + "倍役満"
        : "暫定合計：" + totalHan + "翻";

    area.appendChild(total);
}