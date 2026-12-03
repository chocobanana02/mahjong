function getBasicYaku(tiles, fixedMelds = [], context = {}) {
    let result = [];

    if (!isPlayerWinningHand(tiles, fixedMelds)) {
        return result;
    }

    // 国士無双は特殊な和了形なので先に判定
    if (fixedMelds.length === 0 && isKokushi(tiles)) {
        return [{
            name: "国士無双",
            han: 0,
            yakuman: 1
        }];
    }

    // 手牌と副露を合わせる
    let allTiles = tiles.slice();

    for (let meld of fixedMelds) {
        allTiles = allTiles.concat(meld.tiles);
    }

    // 門前判定
    let menzen = fixedMelds.every(function(meld) {
        return meld.type === "closedKan";
    });

    function add(name, han) {
        result.push({
            name: name,
            han: han
        });
    }

    // リーチ
    if (menzen && context.riichi) {
    if (context.doubleRiichi) {
        add("ダブルリーチ", 2);
    } else {
        add("リーチ", 1);
    }
}

    // 門前清自摸和
    if (menzen && context.tsumo) {
        add("門前清自摸和", 1);
    }

    // タンヤオ
    if (allTiles.every(function(tile) {
        return tile[1] !== "z" &&
            tile[0] !== "1" &&
            tile[0] !== "9";
    })) {
        add("タンヤオ", 1);
    }

    // 刻子・槓子があるか確認
    function hasTriplet(tile) {
        return allTiles.filter(function(t) {
            return t === tile;
        }).length >= 3;
    }

    // 三元牌
    for (let tile of ["5z", "6z", "7z"]) {
        if (hasTriplet(tile)) {
            add("役牌：" + getTileLabel(tile), 1);
        }
    }

    // 場風牌
    if (context.roundWind &&
        hasTriplet(context.roundWind)) {

        add("場風：" +
            getTileLabel(context.roundWind), 1);
    }

    // 自風牌
    if (context.seatWind &&
        hasTriplet(context.seatWind)) {

        add("自風：" +
            getTileLabel(context.seatWind), 1);
    }

    // 七対子
    if (fixedMelds.length === 0 &&
        isSevenPairs(tiles)) {

        add("七対子", 2);
    }

    return result;
}
function getYakuContext(
    cpu, tsumo, winningTile = null, chankan = false
) {
    let winds = ["1z", "2z", "3z", "4z"];

    let seat = cpu === null
        ? 0
        : cpus.indexOf(cpu) + 1;

    let state = getRoundEvents(cpu);

    let river = cpu === null
        ? discard
        : cpu.discard;

    let riichi = cpu === null
        ? playerRiichi
        : cpu.riichi;

    return {
        riichi: riichi,

        tsumo: tsumo,
        roundWind: "1z",
        seatWind: winds[seat],
        winningTile: winningTile,

        doubleRiichi: state.doubleRiichi,
        ippatsu: state.ippatsu,

        rinshan:
            tsumo && state.drawKind === "rinshan",

        chankan:
            !tsumo && chankan,

        haitei:
            tsumo &&
            state.drawKind === "normal" &&
            wall.length === 0,

        houtei:
            !tsumo &&
            !chankan &&
            wall.length === 0,

        firstDraw:
            tsumo &&
            river.length === 0 &&
            !roundInterrupted &&
            state.drawKind === "normal",

        doraIndicators:
            getDoraIndicators(),

        uraDoraIndicators:
            riichi ? getUraDoraIndicators() : []
    };
}
function getSequenceYaku(pattern, context = {}) {
    let result = [];

    if (pattern.kind !== "normal") {
        return result;
    }

    let groups = pattern.groups;

    let menzen = groups.every(group => !group.open);

    let sequences = groups.filter(function(group) {
        return group.type === "sequence";
    });

    let starts = sequences.map(function(group) {
        return group.tiles[0];
    });

    function add(name, han) {
        result.push({name: name, han: han});
    }

    // 平和
    let valuePair = [
        "5z", "6z", "7z",
        context.roundWind,
        context.seatWind
    ].includes(pattern.pair);

    let pairKnown = pattern.pair[1] !== "z" ||
        (context.roundWind && context.seatWind);

    if (menzen &&
        sequences.length === 4 &&
        pairKnown &&
        !valuePair &&
        pattern.wait === "ryanmen") {

        add("平和", 1);
    }

    // 一盃口・二盃口
    if (menzen) {
        let pairs = 0;

        for (let start of new Set(starts)) {
            let count = starts.filter(function(t) {
                return t === start;
            }).length;

            pairs += Math.floor(count / 2);
        }

        if (pairs === 2) {
            add("二盃口", 3);

        } else if (pairs === 1) {
            add("一盃口", 1);
        }
    }

    // 三色同順
    for (let n = 1; n <= 7; n++) {
        if (["m", "p", "s"].every(function(suit) {
            return starts.includes(n + suit);
        })) {

            add("三色同順", menzen ? 2 : 1);
            break;
        }
    }

    // 一気通貫
    for (let suit of ["m", "p", "s"]) {
        if ([1, 4, 7].every(function(n) {
            return starts.includes(n + suit);
        })) {

            add("一気通貫", menzen ? 2 : 1);
            break;
        }
    }

    return result;
}
function getYakuCandidates(
    tiles, fixedMelds = [], context = {}
) {
    let basic = getBasicYaku(
        tiles, fixedMelds, context
    );

    let patterns = getWinningPatterns(
        tiles,
        fixedMelds,
        context.winningTile ?? null
    );

    let result = [];

    for (let pattern of patterns) {

        // 役満の判定
        let yakuman = getYakuman(
            tiles, fixedMelds, pattern, context
        );

        if (yakuman.length > 0) {
            result.push({
                pattern: pattern,
                yakus: yakuman
            });

            continue;
        }

        // 通常役の判定
        let yakus = basic.filter(function(yaku) {
            return yaku.name !== "七対子" ||
                pattern.kind === "sevenPairs";
        });

        yakus = yakus.concat(
            getSequenceYaku(pattern, context)
        );

        yakus = yakus.concat(
            getTripletYaku(pattern, context)
        );

        yakus = yakus.concat(
            getTileCompositionYaku(
                tiles, fixedMelds, pattern
            )
        );

        yakus = yakus.concat(
            getSituationYaku(
                fixedMelds, context
            )
        );

        // ドラ・裏ドラの加算
        yakus = addDoraYaku(
            yakus,
            tiles,
            fixedMelds,
            context
        );

        result.push({
            pattern: pattern,
            yakus: yakus
        });
    }

    return result;
}
function getYaku(tiles, fixedMelds = [], context = {}) {
    let candidates = getYakuCandidates(
        tiles, fixedMelds, context
    );

    candidates.sort(function(a, b) {
        let yakuman = c => c.yakus.reduce(
            (sum, y) => sum + (y.yakuman || 0), 0
        );

        let han = c => c.yakus.reduce(
            (sum, y) => sum + y.han, 0
        );

        return yakuman(b) - yakuman(a) ||
            han(b) - han(a);
    });

    return candidates.length
        ? candidates[0].yakus
        : [];
}
function getTripletYaku(pattern, context = {}) {
    let result = [];

    if (pattern.kind !== "normal") {
        return result;
    }

    let groups = pattern.groups;

    let triplets = groups.filter(group =>
        group.type === "triplet" ||
        group.type === "kan"
    );

    let starts = triplets.map(group => group.tiles[0]);

    function add(name, han) {
        result.push({name: name, han: han});
    }

    // 対々和
    if (triplets.length === 4) {
        add("対々和", 2);
    }

    // 暗刻・暗槓の数を調べる
    let concealed = groups.filter(function(group, i) {
        if (group.open ||
            (group.type !== "triplet" &&
             group.type !== "kan")) {
            return false;
        }

        // ロンで完成した刻子は除外
        if (!context.tsumo &&
            pattern.wait === "shanpon" &&
            pattern.winningGroupIndex === i) {

            return false;
        }

        return true;
    }).length;

    // 三暗刻
    if ((context.tsumo || pattern.wait != null) &&
        concealed >= 3) {

        add("三暗刻", 2);
    }

    // 三色同刻
    for (let n = 1; n <= 9; n++) {
        if (["m", "p", "s"].every(suit =>
            starts.includes(n + suit)
        )) {
            add("三色同刻", 2);
            break;
        }
    }

    // 三槓子
    let kans = groups.filter(group =>
        group.type === "kan"
    ).length;

    if (kans === 3) {
        add("三槓子", 2);
    }

    // 小三元
    let dragons = ["5z", "6z", "7z"];

    let dragonTriplets = dragons.filter(tile =>
        starts.includes(tile)
    ).length;

    if (dragonTriplets === 2 &&
        dragons.includes(pattern.pair)) {

        add("小三元", 2);
    }

    return result;
}
function getTileCompositionYaku(tiles, fixedMelds, pattern) {
    let result = [];

    if (pattern.kind === "kokushi") {
        return result;
    }

    let allTiles = tiles.slice();

    for (let meld of fixedMelds) {
        allTiles = allTiles.concat(meld.tiles);
    }

    let menzen = fixedMelds.every(meld =>
        meld.type === "closedKan"
    );

    function add(name, han) {
        result.push({name: name, han: han});
    }

    // 字牌かどうか
    function isHonor(tile) {
        return tile[1] === "z";
    }

    // 老頭牌（1・9）かどうか
    function isTerminal(tile) {
        return !isHonor(tile) &&
            (tile[0] === "1" || tile[0] === "9");
    }

    // 么九牌（1・9・字牌）かどうか
    function isYaochu(tile) {
        return isHonor(tile) || isTerminal(tile);
    }

    let hasHonor = allTiles.some(isHonor);
    let hasTerminal = allTiles.some(isTerminal);

    // 数牌の種類を調べる
    let suits = new Set(
        allTiles
            .filter(tile => !isHonor(tile))
            .map(tile => tile[1])
    );

    // 混一色・清一色
    if (suits.size === 1) {
        if (hasHonor) {
            add("混一色", menzen ? 3 : 2);
        } else {
            add("清一色", menzen ? 6 : 5);
        }
    }

    // 混老頭
    if (hasHonor &&
        hasTerminal &&
        allTiles.every(isYaochu)) {

        add("混老頭", 2);
    }

    // 混全帯么九・純全帯么九
    if (pattern.kind === "normal") {
        let hasSequence = pattern.groups.some(group =>
            group.type === "sequence"
        );

        let allOutside = isYaochu(pattern.pair) &&
            pattern.groups.every(group =>
                group.tiles.some(isYaochu)
            );

        if (hasSequence && allOutside) {
            if (hasHonor) {
                add("混全帯么九", menzen ? 2 : 1);
            } else {
                add("純全帯么九", menzen ? 3 : 2);
            }
        }
    }

    return result;
}
function getSituationYaku(fixedMelds, context = {}) {
    let result = [];

    let menzen = fixedMelds.every(meld =>
        meld.type === "closedKan"
    );

    function add(name) {
        result.push({name: name, han: 1});
    }

    // 一発
    if (menzen &&
        context.riichi &&
        context.ippatsu) {

        add("一発");
    }

    if (context.tsumo) {

        // 嶺上開花
        if (context.rinshan) {
            add("嶺上開花");

        // 海底摸月
        } else if (context.haitei) {
            add("海底摸月");
        }

    } else {

        // 槍槓
        if (context.chankan) {
            add("槍槓");

        // 河底撈魚
        } else if (context.houtei) {
            add("河底撈魚");
        }
    }

    return result;
}
function getYakuman(
    tiles, fixedMelds, pattern, context = {}
) {
    let result = [];

    let allTiles = tiles.concat(
        ...fixedMelds.map(meld => meld.tiles)
    );

    function add(name, multiplier = 1) {
        result.push({
            name: name,
            han: 0,
            yakuman: multiplier
        });
    }

    // 天和・地和
    if (context.tsumo &&
        context.firstDraw &&
        fixedMelds.length === 0) {

        if (context.seatWind === "1z") {
            add("天和");

        } else if (["2z", "3z", "4z"]
            .includes(context.seatWind)) {

            add("地和");
        }
    }

    // 国士無双
    if (pattern.kind === "kokushi") {
        let rest = removeTiles(
            tiles, [context.winningTile]
        );

        if (rest !== null &&
            new Set(rest).size === 13) {

            add("国士無双十三面待ち", 2);

        } else {
            add("国士無双");
        }

        return result;
    }

    // 字一色
    if (allTiles.every(t => t[1] === "z")) {
        add("字一色");
    }

    // 清老頭
    if (allTiles.every(t =>
        t[1] !== "z" &&
        ["1", "9"].includes(t[0])
    )) {
        add("清老頭");
    }

    // 緑一色
    let green = [
        "2s", "3s", "4s",
        "6s", "8s", "6z"
    ];

    if (allTiles.every(t => green.includes(t))) {
        add("緑一色");
    }

    // 九蓮宝燈
    if (fixedMelds.length === 0 &&
        ["m", "p", "s"].includes(tiles[0][1]) &&
        tiles.every(t => t[1] === tiles[0][1])) {

        let suit = tiles[0][1];

        let base = [..."1112345678999"]
            .map(n => n + suit);

        if (removeTiles(tiles, base) !== null) {

            let rest = removeTiles(
                tiles, [context.winningTile]
            );

            if (rest !== null &&
                removeTiles(rest, base) !== null) {

                add("純正九蓮宝燈", 2);

            } else {
                add("九蓮宝燈");
            }
        }
    }

    // 以下は通常の4面子1雀頭が対象
    if (pattern.kind !== "normal") {
        return result;
    }

    let groups = pattern.groups;

    let triplets = groups.filter(g =>
        g.type === "triplet" ||
        g.type === "kan"
    );

    let starts = triplets.map(g => g.tiles[0]);

    // 大三元
    if (["5z", "6z", "7z"].every(t =>
        starts.includes(t)
    )) {
        add("大三元");
    }

    // 大四喜・小四喜
    let winds = ["1z", "2z", "3z", "4z"];

    let windCount = winds.filter(t =>
        starts.includes(t)
    ).length;

    if (windCount === 4) {
        add("大四喜", 2);

    } else if (windCount === 3 &&
        winds.includes(pattern.pair)) {

        add("小四喜");
    }

    // 四槓子
    if (groups.filter(g =>
        g.type === "kan"
    ).length === 4) {

        add("四槓子");
    }

    // 四暗刻・四暗刻単騎
    if (triplets.length === 4 &&
        triplets.every(g => !g.open)) {

        if (pattern.wait === "tanki") {
            add("四暗刻単騎", 2);

        } else if (context.tsumo) {
            add("四暗刻");
        }
    }

    return result;
}
function addDoraYaku(
    yakus, tiles, fixedMelds, context = {}
) {
    // 役満・役なしの場合はドラを加算しない
    if (yakus.some(yaku => yaku.yakuman) ||
        !yakus.some(yaku =>
            !yaku.bonus && yaku.han > 0
        )) {

        return yakus;
    }

    // 手牌と副露を合わせる
    let allTiles = tiles.slice();

    for (let meld of fixedMelds) {
        allTiles = allTiles.concat(meld.tiles);
    }

    let result = yakus.slice();

    // 表示牌ごとにドラを数える
    function countIndicators(indicators) {
        let total = 0;

        for (let indicator of indicators) {
            total += countDora(allTiles, indicator);
        }

        return total;
    }

    // ドラ・カンドラ
    let dora = countIndicators(
        context.doraIndicators ?? []
    );

    if (dora > 0) {
        result.push({
            name: "ドラ",
            han: dora,
            bonus: true
        });
    }

    // 裏ドラ・カン裏ドラ
    if (context.riichi) {
        let ura = countIndicators(
            context.uraDoraIndicators ?? []
        );

        if (ura > 0) {
            result.push({
                name: "裏ドラ",
                han: ura,
                bonus: true
            });
        }
    }

    return result;
}
function hasWinningYaku(tiles, fixedMelds, context) {
    if (!isPlayerWinningHand(tiles, fixedMelds)) {
        return false;
    }

    let yakus = getYaku(tiles, fixedMelds, context);

    return yakus.some(function(yaku) {
        return yaku.yakuman > 0 ||
            (!yaku.bonus && yaku.han > 0);
    });
}