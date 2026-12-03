function createWall() {
    wall = [];

    for (let i = 1; i <= 9; i++) {
        for (let j = 1; j <= 4; j++) {
            wall.push(i + "m");
        }
    }

    for (let i = 1; i <= 9; i++) {
        for (let j = 1; j <= 4; j++) {
            wall.push(i + "p");
        }
    }

    for (let i = 1; i <= 9; i++) {
        for (let j = 1; j <= 4; j++) {
            wall.push(i + "s");
        }
    }

    for (let i = 1; i <= 7; i++) {
        for (let j = 1; j <= 4; j++) {
            wall.push(i + "z");
        }
    }
}
function drawTile() {
    let number = Math.floor(Math.random() * wall.length);
    let tile = wall.splice(number, 1)[0];

    showWallCount();

    return tile;
}
function sortHand() {
    hand.sort(function (a, b) {
        if (a[1] === b[1]) {
            return Number(a[0]) - Number(b[0]);
        }

        return "mpsz".indexOf(a[1]) - "mpsz".indexOf(b[1]);
    });
}
function createDeadWall() {
    deadWall = [];

    for (let i = 0; i < 14; i++) {
        deadWall.push(drawTile());
    }
}
function getDora(tile) {
    let number = Number(tile[0]);
    let suit = tile[1];

    if (suit === "z") {
        if (number === 4) {
            return "1z";
        }

        if (number === 7) {
            return "5z";
        }
    } else {
        if (number === 9) {
            return "1" + suit;
        }
    }

    return (number + 1) + suit;
}
function getDoraIndicator() {
    return deadWall[4];
}
function getUraDoraIndicator() {
    return deadWall[5];
}
function countDora(tiles, indicator) {
    let dora = getDora(indicator);

    let count = tiles.filter(function(t) {
        return t === dora;
    }).length;

    return count;
}
function getTileLabel(tile) {
    let number = Number(tile[0]);
    let suit = tile[1];

    let kanjiNumbers = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

    if (suit === "m") {
        return kanjiNumbers[number] + "萬";
    }

    if (suit === "p") {
        return kanjiNumbers[number] + "筒";
    }

    if (suit === "s") {
        return kanjiNumbers[number] + "索";
    }

    if (tile === "1z") {
        return "東";
    }

    if (tile === "2z") {
        return "南";
    }

    if (tile === "3z") {
        return "西";
    }

    if (tile === "4z") {
        return "北";
    }

    if (tile === "5z") {
        return "白";
    }

    if (tile === "6z") {
        return "發";
    }

    if (tile === "7z") {
        return "中";
    }

    return tile;
}
function tilesToText(tiles) {
    let result = [];

    for (let i = 0; i < tiles.length; i++) {
        result.push(getTileLabel(tiles[i]));
    }

    return result.join(" ");
}
function canDrawRinshan() {
    return kanCount < 4 && wall.length > 0;
}
function drawRinshanTile() {
    if (!canDrawRinshan()) {
        return null;
    }

    let tile = deadWall[kanCount];

    deadWall[kanCount] = drawTile();

    kanCount++;

    return tile;
}
function getDoraIndicators() {
    let result = [];

    for (let i = 0; i <= kanCount; i++) {
        result.push(deadWall[4 + i * 2]);
    }

    return result;
}
function getUraDoraIndicators() {
    let result = [];

    for (let i = 0; i <= kanCount; i++) {
        result.push(deadWall[5 + i * 2]);
    }

    return result;
}