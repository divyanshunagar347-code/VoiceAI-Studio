const textInput = document.getElementById("textInput");
const language = document.getElementById("language");
const voiceSelect = document.getElementById("voice");
const speed = document.getElementById("speed");
const speedValue = document.getElementById("speedValue");
const wordCount = document.getElementById("wordCount");
const generateBtn = document.getElementById("generateBtn");
const stopBtn = document.getElementById("stopBtn");
const status = document.getElementById("status");

let availableVoices = [];

function loadVoices() {
    availableVoices = speechSynthesis.getVoices();
    updateVoiceList();
}

function updateVoiceList() {
    const selectedLanguage = language.value;

    voiceSelect.innerHTML = "";

    const filteredVoices = availableVoices.filter(voice =>
        voice.lang.toLowerCase().startsWith(selectedLanguage)
    );

    if (filteredVoices.length === 0) {
        voiceSelect.innerHTML =
            '<option value="">No voice available</option>';
        return;
    }

    filteredVoices.forEach((voice, index) => {
        const option = document.createElement("option");
        option.value = availableVoices.indexOf(voice);
        option.textContent = voice.name;
        voiceSelect.appendChild(option);
    });
}

speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

language.addEventListener("change", updateVoiceList);

textInput.addEventListener("input", () => {
    const words = textInput.value.trim()
        ? textInput.value.trim().split(/\s+/).length
        : 0;

    wordCount.textContent = `${words} words`;
});

speed.addEventListener("input", () => {
    speedValue.textContent = `${speed.value}x`;
});

generateBtn.addEventListener("click", () => {
    const text = textInput.value.trim();

    if (!text) {
        status.textContent = "Please enter some text first!";
        return;
    }

    if (!("speechSynthesis" in window)) {
        status.textContent = "Speech is not supported in this browser.";
        return;
    }

    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    const selectedVoice = availableVoices[voiceSelect.value];

    if (selectedVoice) {
        speech.voice = selectedVoice;
    }

    speech.rate = Number(speed.value);

    speech.onstart = () => {
        status.textContent = "Speaking...";
    };

    speech.onend = () => {
        status.textContent = "Speech completed!";
    };

    speech.onerror = () => {
        status.textContent = "Something went wrong. Try again.";
    };

    speechSynthesis.speak(speech);
});

stopBtn.addEventListener("click", () => {
    speechSynthesis.cancel();
    status.textContent = "Speech stopped.";
});

const mithiFrame = document.getElementById("mithiFrame");

mithiFrame.onload = () => {
    status.textContent = "Loading Mithi AI model...";

    const checkMithi = setInterval(() => {
        const mithi = mithiFrame.contentWindow.mithi;

        if (mithi && mithi.ready) {
            clearInterval(checkMithi);
            status.textContent = "Mithi AI is ready!";
            console.log("Mithi AI connected successfully!");
        }
    }, 500);
};
language.addEventListener("change", () => {
    voiceSelect.innerHTML = `
        <option value="satvik">Satvik (Male)</option>
        <option value="charvi">Charvi (Female)</option>
    `;
});

generateBtn.addEventListener("click", async (event) => {
    event.stopImmediatePropagation();

    const text = textInput.value.trim();

    if (!text) {
        status.textContent = "Please enter some text first!";
        return;
    }

    const mithi = mithiFrame.contentWindow.mithi;

    if (!mithi?.ready) {
        status.textContent = "Mithi AI is still loading...";
        return;
    }

    try {
        status.textContent = "Generating AI voice...";

        const result = await mithi.synth(
            text,
            language.value,
            voiceSelect.value,
            {
                speed: Number(speed.value),
                writer_temp: 0.65,
                pitch_shift: 0.6,
                seed: 1
            },
            false
        );

        const samples = result.take.audio();
        const sampleRate = 24000;
        const buffer = new ArrayBuffer(44 + samples.length * 2);
        const view = new DataView(buffer);

        function writeString(offset, value) {
            for (let i = 0; i < value.length; i++) {
                view.setUint8(offset + i, value.charCodeAt(i));
            }
        }

        writeString(0, "RIFF");
        view.setUint32(4, 36 + samples.length * 2, true);
        writeString(8, "WAVE");
        writeString(12, "fmt ");
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeString(36, "data");
        view.setUint32(40, samples.length * 2, true);

        for (let i = 0; i < samples.length; i++) {
            const sample = Math.max(-1, Math.min(1, samples[i]));
            view.setInt16(44 + i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
        }

        const blob = new Blob([buffer], { type: "audio/wav" });
        const url = URL.createObjectURL(blob);

        const audio = document.createElement("audio");
        audio.controls = true;
        audio.src = url;

        const download = document.createElement("a");
        download.href = url;
        download.download = "voiceai-speech.wav";
        download.textContent = "Download Audio";

        const area = document.querySelector(".download-area");
        area.replaceChildren(
            Object.assign(document.createElement("h3"), { textContent: "Your Audio" }),
            audio,
            download
        );

        status.textContent = "AI voice generated successfully!";
    } catch (error) {
        console.error(error);
        status.textContent = "Generation failed: " + error.message;
    }
}, true);

stopBtn.addEventListener("click", () => {
    const audio = document.querySelector(".download-area audio");

    if (audio) {
        audio.pause();
        audio.currentTime = 0;
    }

    status.textContent = "Audio stopped.";
});

const fileInput = document.getElementById("fileInput");

fileInput.addEventListener("change", (event) => {
    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
        textInput.value = reader.result;
        textInput.dispatchEvent(new Event("input"));
        status.textContent = "Script uploaded successfully!";
    };

    reader.readAsText(file);
});