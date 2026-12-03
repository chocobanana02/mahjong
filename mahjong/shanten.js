function getSevenPairsShanten(tiles) {
    let types = new Set(tiles);
    let pairs = 0;
    let allTypes = getAllTileTypes();

    for (let i = 0; i < allTypes.length; i++) {
        let tile = allTypes[i];

        let count = tiles.filter(function(t) {
            return t === tile;
        }).length;

        if (count >= 2) {
            pairs++;
        }
    }

    return 6 - pairs + Math.max(0, 7 - types.size);
}
function getKokushiShanten(tiles) {
    let required = [
        "1m", "9m",
        "1p", "9p",
        "1s", "9s",
        "1z", "2z", "3z", "4z",
        "5z", "6z", "7z"
    ];

    let types = 0;
    let pair = 0;

    for (let i = 0; i < required.length; i++) {
        let count = tiles.filter(function(t) {
            return t === required[i];
        }).length;

        if (count >= 1) {
            types++;
        }

        if (count >= 2) {
            pair = 1;
        }
    }

    return 13 - types - pair;
}
function getNormalShanten(tiles, fixedMeldCount = 0) {
    let counts = Array(34).fill(0);

    for (let tile of tiles) {
        let suit = "mpsz".indexOf(tile[1]);
        let index = suit * 9 + Number(tile[0]) - 1;
        counts[index]++;
    }

    let best = 8;

    function search(i, melds, taatsu, pair) {

        while (i < 34 && counts[i] === 0) {
            i++;
        }

        if (i === 34) {
            let usable = Math.min(taatsu, 4 - melds);
            let shanten = 8 - 2 * melds - usable - pair;

            best = Math.min(best, shanten);
            return;
        }

        function tryGroup(group, m, t, p) {
            for (let j of group) {
                counts[j]--;
            }

            search(i, m, t, p);

            for (let j of group) {
                counts[j]++;
            }
        }

        // 刻子・順子
        if (melds < 4) {
            if (counts[i] >= 3) {
                tryGroup([i, i, i],
                    melds + 1, taatsu, pair);
            }

            if (i < 27 && i % 9 <= 6 &&
                counts[i + 1] > 0 &&
                counts[i + 2] > 0) {

                tryGroup([i, i + 1, i + 2],
                    melds + 1, taatsu, pair);
            }
        }

        // 雀頭
        if (counts[i] >= 2 && pair === 0) {
            tryGroup([i, i],
                melds, taatsu, 1);
        }

        // 未完成の面子
        if (melds + taatsu < 4) {

            if (counts[i] >= 2) {
                tryGroup([i, i],
                    melds, taatsu + 1, pair);
            }

            if (i < 27 && i % 9 <= 7 &&
                counts[i + 1] > 0) {

                tryGroup([i, i + 1],
                    melds, taatsu + 1, pair);
            }

            if (i < 27 && i % 9 <= 6 &&
                counts[i + 2] > 0) {

                tryGroup([i, i + 2],
                    melds, taatsu + 1, pair);
            }
        }

        // どの組にも使わない牌
        tryGroup([i], melds, taatsu, pair);
    }

    search(0, fixedMeldCount, 0, 0);

    return best;
}
function getShanten(tiles, fixedMelds = []) {
    let best = getNormalShanten(
        tiles, fixedMelds.length
    );

    if (fixedMelds.length === 0) {
        best = Math.min(
            best,
            getSevenPairsShanten(tiles),
            getKokushiShanten(tiles)
        );
    }

    if (best === 0) {
        let owned = tiles.slice();

        for (let meld of fixedMelds) {
            owned = owned.concat(meld.tiles);
        }

        let hasFour = owned.some(function(tile) {
            return owned.filter(function(t) {
                return t === tile;
            }).length >= 4;
        });

        if (hasFour) {
            let waitingLength =
                13 - fixedMelds.length * 3;

            if (tiles.length === waitingLength &&
                getPlayerWaits(
                    tiles, fixedMelds
                ).length === 0) {

                return 1;
            }

            if (tiles.length === waitingLength + 1) {
                let canReachTenpai = tiles.some(
                    function(tile, i) {
                        let rest = tiles.slice();
                        rest.splice(i, 1);

                        return getPlayerWaits(
                            rest, fixedMelds
                        ).length > 0;
                    }
                );

                if (!canReachTenpai) {
                    return 1;
                }
            }
        }
    }

    return best;
}
function getDiscardOptions(tiles) {
    let result = [];

    if (tiles.length !== 14) {
        return result;
    }

    for (let i = 0; i < tiles.length; i++) {
        let rest = tiles.slice();

        let tile = rest.splice(i, 1)[0];

        let shanten = getShanten(rest);

        result.push({
            index: i,
            tile: tile,
            shanten: shanten
        });
    }

    return result;
}
function getBestDiscards(tiles) {
    let options = getDiscardOptions(tiles);

    if (options.length === 0) {
        return [];
    }

    let best = Infinity;

    for (let option of options) {
        if (option.shanten < best) {
            best = option.shanten;
        }
    }

    return options.filter(function(option) {
        return option.shanten === best;
    });
}
function getEffectiveTiles(tiles) {
    let result = [];

    if (tiles.length !== 13) {
        return result;
    }

    let current = getShanten(tiles);
    let allTypes = getAllTileTypes();

    for (let tile of allTypes) {

        let count = tiles.filter(function(t) {
            return t === tile;
        }).length;

        if (count >= 4) {
            continue;
        }

        let testHand = tiles.concat(tile);
        let next = getShanten(testHand);

        if (next < current) {
            result.push(tile);
        }
    }

    return result;
}
function getUkeireCount(tiles, visibleTiles = []) {
    let effective = getEffectiveTiles(tiles);
    let total = 0;

    for (let tile of effective) {

        let ownCount = tiles.filter(function(t) {
            return t === tile;
        }).length;

        let visibleCount = visibleTiles.filter(function(t) {
            return t === tile;
        }).length;

        let remaining = Math.max(
            0, 4 - ownCount - visibleCount
        );

        total += remaining;
    }

    return total;
}
function chooseBestDiscard(
    tiles, visibleTiles = [], allowedIndices = null
) {
    let options = getDiscardOptions(tiles);

    if (allowedIndices !== null) {
        options = options.filter(function(option) {
            return allowedIndices.includes(option.index);
        });
    }

    if (options.length === 0) {
        return tiles.length - 1;
    }

    let minShanten = Math.min(
        ...options.map(function(option) {
            return option.shanten;
        })
    );

    options = options.filter(function(option) {
        return option.shanten === minShanten;
    });

    let best = -1;
    let candidates = [];

    for (let option of options) {
        let rest = tiles.slice();
        rest.splice(option.index, 1);

        let visible = visibleTiles.concat(option.tile);
        let ukeire = getUkeireCount(rest, visible);

        if (ukeire > best) {
            best = ukeire;
            candidates = [option.index];

        } else if (ukeire === best) {
            candidates.push(option.index);
        }
    }

    let random = Math.floor(
        Math.random() * candidates.length
    );

    return candidates[random];
}
