let soundContext = null;
let soundNextTime = 0;
let soundNodes = new Set();
let soundMaster = null;

const soundPatterns = {
    draw: [[500, 0.05]],
    discard: [[900, 0.04], [350, 0.04]],
    call: [[600, 0.08], [900, 0.10]],
    kan: [[400, 0.07], [600, 0.07], [1000, 0.12]],
    riichi: [[500, 0.08], [750, 0.08], [1200, 0.15]],
    win: [[600, 0.12], [800, 0.12], [1000, 0.25]],
    turn: [[1000, 0.08], [1400, 0.08]],
    notice: [[800, 0.08], [800, 0.08]]
};

function playSound(type, message = "") {
    if (message !== "") {
        addGameLog(message);
    }

    let pattern = soundPatterns[type];

    if (!pattern) {
        return;
    }

    try {
        if (soundContext === null) {
            soundContext = new AudioContext();

            soundMaster = soundContext.createGain();

            soundMaster.connect(soundContext.destination);

            updateSoundVolume();
        }

        if (soundContext.state === "suspended") {
            soundContext.resume().catch(function () { });
        }

        let time = Math.max(
            soundContext.currentTime + 0.01,
            soundNextTime
        );

        for (let note of pattern) {
            let oscillator = soundContext.createOscillator();
            let gain = soundContext.createGain();

            oscillator.type = "triangle";
            oscillator.frequency.value = note[0];

            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.exponentialRampToValueAtTime(
                0.05, time + 0.008
            );
            gain.gain.exponentialRampToValueAtTime(
                0.0001, time + note[1]
            );

            oscillator.connect(gain);
            gain.connect(soundMaster);

            soundNodes.add(oscillator);

            oscillator.onended = function () {
                soundNodes.delete(oscillator);
                oscillator.disconnect();
                gain.disconnect();
            };

            oscillator.start(time);
            oscillator.stop(time + note[1]);

            time += note[1] + 0.025;
        }

        soundNextTime = time + 0.04;

    } catch (error) {
        console.warn("効果音の再生に失敗しました", error);
    }
}

function addGameLog(message) {
    let area = document.getElementById("eventLog");

    if (!area) {
        return;
    }

    let text = document.createElement("div");
    text.textContent = message;

    area.prepend(text);

    while (area.children.length > 8) {
        area.lastElementChild.remove();
    }
}

function resetSound() {
    for (let node of soundNodes) {
        try {
            node.stop();
        } catch (error) { }
    }

    soundNodes.clear();
    soundNextTime = 0;

    let area = document.getElementById("eventLog");

    if (area) {
        area.textContent = "";
    }
}
function updateSoundVolume() {
    if (soundMaster === null) {
        return;
    }

    let volume = settings.muted
        ? 0
        : settings.volume / 100;

    soundMaster.gain.setValueAtTime(
        volume,
        soundContext.currentTime
    );
}