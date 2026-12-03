const defaultSettings = {
    volume: 100,
    muted: false,
    cpuDelay: 1
};

const settings = {...defaultSettings};

function loadSettings() {
    try {
        let saved = JSON.parse(
            localStorage.getItem("mahjongSettings") || "{}"
        );

        if (saved && Number.isFinite(saved.volume)) {
            settings.volume = Math.max(
                0, Math.min(100, saved.volume)
            );
        }

        if (saved && typeof saved.muted === "boolean") {
            settings.muted = saved.muted;
        }

        if (saved && [0.5, 1, 1.5].includes(saved.cpuDelay)) {
            settings.cpuDelay = saved.cpuDelay;
        }

    } catch (error) {
        console.warn("設定を読み込めませんでした", error);
    }
}

function saveSettings() {
    try {
        localStorage.setItem(
            "mahjongSettings",
            JSON.stringify(settings)
        );

    } catch (error) {
        console.warn("設定を保存できませんでした", error);
    }
}

function showSettings() {
    document.getElementById("soundVolume").value =
        settings.volume;

    document.getElementById("volumeLabel").textContent =
        settings.volume + "%";

    document.getElementById("soundMute").checked =
        settings.muted;

    document.getElementById("cpuSpeed").value =
        settings.cpuDelay;
}

function changeSettings() {
    settings.volume = Number(
        document.getElementById("soundVolume").value
    );

    settings.muted =
        document.getElementById("soundMute").checked;

    settings.cpuDelay = Number(
        document.getElementById("cpuSpeed").value
    );

    showSettings();
    updateSoundVolume();
    saveSettings();
}

function openSettings() {
    showSettings();

    document.getElementById("settingsPanel").hidden =
        false;
}

function closeSettings() {
    document.getElementById("settingsPanel").hidden =
        true;
}

function resetSettings() {
    Object.assign(settings, defaultSettings);

    showSettings();
    updateSoundVolume();
    saveSettings();
}

loadSettings();
showSettings();