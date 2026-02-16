const URL = "./my_model/"; 

let model, webcam, maxPredictions;
let animationId;
let isRunning = false; 

async function loadModel() {
    if (!model) {
        model = await tmImage.load(URL + "model.json", URL + "metadata.json");
        maxPredictions = model.getTotalClasses();
    }
}

async function init() {
    isRunning = true;
    document.getElementById('status-text').innerText = "⏳ Loading...";

    try {
        await loadModel();
        
        webcam = new tmImage.Webcam(250, 250, true);
        await webcam.setup();
        await webcam.play();
        
        const container = document.getElementById('webcam-container');
        container.innerHTML = '';
        container.appendChild(webcam.canvas);
        
        uiSwitch(true);
        document.getElementById('status-text').innerText = "✅ Analizing";
        
        animationId = window.requestAnimationFrame(loop);
    } catch (e) {
        alert("Camera is not working: " + e);
        stopAll();
    }
}

async function loop() {
    if (!isRunning) return;
    webcam.update();
    await predict(webcam.canvas);
    if (isRunning) animationId = window.requestAnimationFrame(loop);
}

async function predictImage(event) {
    const file = event.target.files[0];
    if (!file) return;

    await loadModel();
    isRunning = true;

    const reader = new FileReader();
    reader.onload = function(e) {
        const img = document.getElementById('image-preview');
        img.src = e.target.result;
        img.onload = async function() {
            uiSwitch(true, true);
            await predict(img);
            isRunning = false;
            document.getElementById('status-text').innerText = "📋 Result";
        }
    }
    reader.readAsDataURL(file);
}

async function predict(input) {
    if (!isRunning) return; 

    const prediction = await model.predict(input);
    const labelContainer = document.getElementById("label-container");
    
    labelContainer.innerHTML = '';

    if (!isRunning) return;

    for (let i = 0; i < maxPredictions; i++) {
        const p = prediction[i];
        const resDiv = document.createElement("div");
        resDiv.className = "result-item";
        
        if (p.probability > 0.6) {
            resDiv.style.borderLeftColor = "var(--primary)";
            resDiv.style.background = "#e8f5e9";
        }

        resDiv.innerHTML = `<span>${p.className}</span><span>${(p.probability * 100).toFixed(0)}%</span>`;
        labelContainer.appendChild(resDiv);
    }
}

function stopAll() {
    isRunning = false;

    if (webcam) {
        try { webcam.stop(); } catch(e) {}
    }
    if (animationId) {
        window.cancelAnimationFrame(animationId);
        animationId = null;
    }

    const container = document.getElementById("label-container");
    if (container) container.innerHTML = '';

    uiSwitch(false);
    document.getElementById('webcam-container').innerHTML = '<div class="placeholder-text">Camera View Here</div>';
    document.getElementById('image-preview-container').style.display = 'none';
    document.getElementById('webcam-container').style.display = 'flex';
    document.getElementById('image-upload').value = '';
    document.getElementById('status-text').innerText = "Image Classifier";
}

function uiSwitch(on, isImg = false) {
    document.getElementById('btn-start').style.display = on ? 'none' : 'block';
    document.getElementById('label-import').style.display = on ? 'none' : 'block';
    document.getElementById('btn-back').style.display = on ? 'block' : 'none';
    if (isImg) {
        document.getElementById('webcam-container').style.display = 'none';
        document.getElementById('image-preview-container').style.display = 'flex';
    }
}