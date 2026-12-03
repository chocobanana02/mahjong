function countTile(tile) {
    let result = hand.filter(function (t) {
        return t === tile;
    });

    return result.length;
}
function findPairs() {
    let pairs = [];

    for (let i = 0; i < hand.length; i++) {
        let tile = hand[i];

        if (countTile(tile) >= 2) {
            if (!pairs.includes(tile)) {
                pairs.push(tile);
            }
        }
    }

    return pairs;
}
function findMelds(tiles, tile) {
    let melds = [];

    let count = tiles.filter(function (t) {
        return t === tile;
    }).length;

    if (count >= 3) {
        melds.push([tile, tile, tile]);
    }

    let number = Number(tile[0]);
    let suit = tile[1];

    if (suit !== "z" && number <= 7) {
        let second = (number + 1) + suit;
        let third = (number + 2) + suit;

        if (tiles.includes(tile) &&
            tiles.includes(second) &&
            tiles.includes(third)) {
            melds.push([tile, second, third]);
        }
    }

    return melds;
}
function canMakeMelds(tiles) {
    if (tiles.length === 0) {
        return true;
    }

    let tile = tiles.slice().sort()[0];
    let melds = findMelds(tiles, tile);

    for (let i = 0; i < melds.length; i++) {
        let rest = removeTiles(tiles, melds[i]);

        if (rest !== null && canMakeMelds(rest)) {
            return true;
        }
    }

    return false;
}
function isWinningHand(tiles) {
    if (tiles.length !== 14) {
        return false;
    }

    if (isSevenPairs(tiles) || isKokushi(tiles)) {
        return true;
    }

    for (let i = 0; i < tiles.length; i++) {
        let tile = tiles[i];
        let rest = removeTiles(tiles, [tile, tile]);

        if (rest !== null && canMakeMelds(rest)) {
            return true;
        }
    }

    return false;
}
function removeTiles(tiles, meld) {
    let copy = tiles.slice();

    for (let i = 0; i < meld.length; i++) {
        let index = copy.indexOf(meld[i]);

        if (index === -1) {
            return null;
        }

        copy.splice(index, 1);
    }

    return copy;
}
function isSevenPairs(tiles) {
    if (tiles.length !== 14) {
        return false;
    }

    let types = new Set(tiles);

    if (types.size !== 7) {
        return false;
    }

    for (let i = 0; i < tiles.length; i++) {
        let count = tiles.filter(function (t) {
            return t === tiles[i];
        }).length;

        if (count !== 2) {
            return false;
        }
    }

    return true;
}
function isKokushi(tiles) {
    if (tiles.length !== 14) {
        return false;
    }

    let required = [
        "1m", "9m",
        "1p", "9p",
        "1s", "9s",
        "1z", "2z", "3z", "4z",
        "5z", "6z", "7z"
    ];

    let types = new Set(tiles);

    if (types.size !== 13) {
        return false;
    }

    for (let i = 0; i < required.length; i++) {
        if (!tiles.includes(required[i])) {
            return false;
        }
    }

    return true;
}
function getAllTileTypes() {
    let types = [];

    for (let i = 1; i <= 9; i++) {
        types.push(i + "m");
        types.push(i + "p");
        types.push(i + "s");
    }

    for (let i = 1; i <= 7; i++) {
        types.push(i + "z");
    }

    return types;
}
function getWaits(tiles) {
    let waits = [];

    if (tiles.length !== 13) {
        return waits;
    }

    let types = getAllTileTypes();

    for (let i = 0; i < types.length; i++) {
        let tile = types[i];

        let count = tiles.filter(function (t) {
            return t === tile;
        }).length;

        if (count >= 4) {
            continue;
        }

        let testHand = tiles.concat(tile);

        if (isWinningHand(testHand)) {
            waits.push(tile);
        }
    }

    return waits;
}
function isTenpai(tiles) {
    return getWaits(tiles).length > 0;
}
function getRiichiDiscards(tiles) {
    let result = [];

    if (tiles.length !== 14) {
        return result;
    }

    for (let i = 0; i < tiles.length; i++) {
        let tile = tiles[i];
        let rest = removeTiles(tiles, [tile]);
        let waits = getWaits(rest);

        if (waits.length > 0) {
            result.push({
                index: i,
                tile: tile,
                waits: waits
            });
        }
    }

    return result;
}
function isDiscardFuriten(tiles, discards) {
    let waits = getWaits(tiles);

    for (let i = 0; i < waits.length; i++) {
        if (discards.includes(waits[i])) {
            return true;
        }
    }

    return false;
}
function isPlayerWinningHand(tiles, fixedMelds = melds) {
    if (fixedMelds.length === 0) {
        return isWinningHand(tiles);
    }

    if (tiles.length !== 14 - fixedMelds.length * 3) {
        return false;
    }

    for (let tile of tiles) {
        let rest = removeTiles(tiles, [tile, tile]);

        if (rest !== null && canMakeMelds(rest)) {
            return true;
        }
    }

    return false;
}
function getPlayerWaits(tiles, fixedMelds = melds) {
    if (tiles.length !== 13 - fixedMelds.length * 3) {
        return [];
    }

    let result = [];
    let owned = tiles.slice();

    for (let meld of fixedMelds) {
        owned = owned.concat(meld.tiles);
    }

    for (let tile of getAllTileTypes()) {
        let count = owned.filter(function(t) {
            return t === tile;
        }).length;

        if (count < 4 &&
            isPlayerWinningHand(
                tiles.concat(tile), fixedMelds
            )) {

            result.push(tile);
        }
    }

    return result;
}
function isPlayerMenzen() {
    return melds.every(function(meld) {
        return meld.type === "closedKan";
    });
}
function getPlayerRiichiDiscards(tiles) {
    let result = [];

    if (!isPlayerMenzen() ||
        tiles.length !== 14 - melds.length * 3) {

        return result;
    }

    for (let i = 0; i < tiles.length; i++) {
        let rest = tiles.slice();

        let tile = rest.splice(i, 1)[0];

        let waits = getPlayerWaits(rest);

        if (waits.length > 0) {
            result.push({
                index: i,
                tile: tile,
                waits: waits
            });
        }
    }

    return result;
}
function getMeldPatterns(tiles) {
    if (tiles.length === 0) {
        return [[]];
    }

    let result = [];
    let first = tiles.slice().sort()[0];

    for (let group of findMelds(tiles, first)) {
        let rest = removeTiles(tiles, group);

        if (rest === null) {
            continue;
        }

        let meld = {
            type: group[0] === group[1]
                ? "triplet"
                : "sequence",

            tiles: group,
            open: false,
            fixed: false
        };

        for (let pattern of getMeldPatterns(rest)) {
            result.push([meld, ...pattern]);
        }
    }

    return result;
}
function getHandPatterns(tiles, fixedMelds = []) {
    if (tiles.length !== 14 - fixedMelds.length * 3) {
        return [];
    }

    let result = [];
    let seen = new Set();

    if (fixedMelds.length === 0) {
        if (isSevenPairs(tiles)) {
            result.push({
                kind: "sevenPairs"
            });
        }

        if (isKokushi(tiles)) {
            result.push({
                kind: "kokushi"
            });
        }
    }

    let fixed = fixedMelds.map(function(meld) {
        return {
            type: meld.type === "chi" ? "sequence" :
                meld.type === "pon" ? "triplet" : "kan",

            tiles: meld.tiles.slice().sort(),
            open: meld.type !== "closedKan",
            fixed: true
        };
    });

    for (let tile of new Set(tiles)) {
        let rest = removeTiles(tiles, [tile, tile]);

        if (rest === null) {
            continue;
        }

        for (let groups of getMeldPatterns(rest)) {
            let key = tile + ":" + groups.map(function(group) {
                return group.tiles.join(",");
            }).sort().join("|");

            if (seen.has(key)) {
                continue;
            }

            seen.add(key);

            result.push({
                kind: "normal",
                pair: tile,
                groups: groups.concat(fixed)
            });
        }
    }

    return result;
}
function getWinningPatterns(
    tiles, fixedMelds = [], winningTile = null
) {
    let result = [];

    for (let pattern of getHandPatterns(tiles, fixedMelds)) {

        if (pattern.kind !== "normal" ||
            winningTile === null) {

            result.push({
                ...pattern,
                wait: null,
                winningGroupIndex: null
            });

            continue;
        }

        // 雀頭を完成させた場合
        if (pattern.pair === winningTile) {
            result.push({
                ...pattern,
                wait: "tanki",
                winningGroupIndex: null
            });
        }

        // 面子を完成させた場合
        for (let i = 0; i < pattern.groups.length; i++) {
            let group = pattern.groups[i];

            if (group.fixed ||
                !group.tiles.includes(winningTile)) {
                continue;
            }

            let wait;

            if (group.type === "triplet") {
                wait = "shanpon";

            } else {
                let position =
                    group.tiles.indexOf(winningTile);

                let start = Number(group.tiles[0][0]);

                if (position === 1) {
                    wait = "kanchan";

                } else if (
                    (start === 1 && position === 2) ||
                    (start === 7 && position === 0)
                ) {
                    wait = "penchan";

                } else {
                    wait = "ryanmen";
                }
            }

            result.push({
                ...pattern,
                wait: wait,
                winningGroupIndex: i
            });
        }
    }

    return result;
}