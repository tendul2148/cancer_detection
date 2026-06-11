document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    const uploadZone = document.getElementById('upload-zone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.getElementById('browse-btn');
    const uploadPrompt = document.getElementById('upload-prompt');
    const previewContainer = document.getElementById('preview-container');
    const imagePreview = document.getElementById('image-preview');
    const clearBtn = document.getElementById('clear-btn');
    const diagnoseBtn = document.getElementById('diagnose-btn');

    const idleState = document.getElementById('idle-state');
    const loadingState = document.getElementById('loading-state');
    const resultsContainer = document.getElementById('results-container');
    const progressBar = document.getElementById('progress-bar');
    
    // Result elements
    const primaryResultCard = document.getElementById('primary-result-card');
    const primarySeverity = document.getElementById('primary-severity');
    const severityText = document.getElementById('severity-text');
    const primaryLabel = document.getElementById('primary-label');
    const primaryConfidence = document.getElementById('primary-confidence');
    const primaryConfidenceBar = document.getElementById('primary-confidence-bar');
    const primaryDescription = document.getElementById('primary-description');
    const predictionList = document.getElementById('prediction-list');

    let selectedFile = null;

    // Trigger browse file explorer
    browseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });

    // Drag-and-drop events
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            uploadZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            uploadZone.classList.remove('dragover');
        }, false);
    });

    uploadZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        handleFiles(dt.files);
    });

    // Clear selected file
    clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetUpload();
    });

    // Handle uploaded file
    function handleFiles(files) {
        if (files.length === 0) return;
        
        const file = files[0];
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (PNG, JPG, WEBP).');
            return;
        }

        selectedFile = file;

        // Render preview image
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            uploadPrompt.classList.add('hidden');
            previewContainer.classList.remove('hidden');
            diagnoseBtn.removeAttribute('disabled');
        };
        reader.readAsDataURL(file);
    }

    // Reset upload zone
    function resetUpload() {
        selectedFile = null;
        fileInput.value = '';
        imagePreview.src = '#';
        previewContainer.classList.add('hidden');
        uploadPrompt.classList.remove('hidden');
        diagnoseBtn.setAttribute('disabled', 'true');
        resetResults();
    }

    // Reset results side
    function resetResults() {
        idleState.classList.remove('hidden');
        loadingState.classList.add('hidden');
        resultsContainer.classList.add('hidden');
        progressBar.style.width = '0%';
    }

    // Click Diagnose button
    diagnoseBtn.addEventListener('click', () => {
        if (!selectedFile) return;

        // Transition states
        idleState.classList.add('hidden');
        resultsContainer.classList.add('hidden');
        loadingState.classList.remove('hidden');
        progressBar.style.width = '0%';

        // Simulate a smooth progress bar animation
        let progress = 0;
        const progressInterval = setInterval(() => {
            if (progress < 90) {
                progress += Math.random() * 10;
                progressBar.style.width = `${Math.min(progress, 90)}%`;
            }
        }, 150);

        // Build request body
        const formData = new FormData();
        formData.append('image', selectedFile);

        // POST request to Flask app
        fetch('/classify', {
            method: 'POST',
            body: formData
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Server returned an error');
            }
            return response.json();
        })
        .then(data => {
            clearInterval(progressInterval);
            progressBar.style.width = '100%';
            
            setTimeout(() => {
                showResults(data);
            }, 300);
        })
        .catch(err => {
            clearInterval(progressInterval);
            console.error(err);
            alert('Classification failed. Please make sure the Flask backend server is running.');
            resetResults();
        });
    });

    // Populate and show results in UI
    function showResults(data) {
        loadingState.classList.add('hidden');
        resultsContainer.classList.remove('hidden');

        const mainPred = data.prediction;
        
        // Clear old severity classes
        primaryResultCard.className = 'primary-result';
        primaryResultCard.classList.add(`severity-${mainPred.severity}`);
        
        // Set severity label text & icons
        severityText.textContent = mainPred.severity;
        const severityIcon = primarySeverity.querySelector('i') || primarySeverity.querySelector('svg');
        if (severityIcon) {
            let newIconName = 'check-circle-2';
            if (mainPred.severity === 'Danger') {
                newIconName = 'alert-octagon';
                primarySeverity.style.color = '#ef4444';
            } else if (mainPred.severity === 'Warning') {
                newIconName = 'alert-triangle';
                primarySeverity.style.color = '#f59e0b';
            } else {
                primarySeverity.style.color = '#10b981';
            }
            const newIcon = document.createElement('i');
            newIcon.setAttribute('data-lucide', newIconName);
            severityIcon.parentNode.replaceChild(newIcon, severityIcon);
        }

        // Set labels
        primaryLabel.textContent = mainPred.label;
        const pct = (mainPred.confidence * 100).toFixed(1);
        primaryConfidence.textContent = `${pct}%`;
        
        // Animate primary confidence bar width
        setTimeout(() => {
            primaryConfidenceBar.style.width = `${pct}%`;
        }, 50);

        primaryDescription.textContent = mainPred.description;

        // Clear details breakdown
        predictionList.innerHTML = '';

        // Populate details breakdown list
        data.all_predictions.forEach(pred => {
            const confidencePct = (pred.confidence * 100).toFixed(1);
            
            const item = document.createElement('div');
            item.className = 'match-item';
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'match-name';
            nameSpan.textContent = pred.label;
            
            const scoreSpan = document.createElement('span');
            scoreSpan.className = 'match-score';
            scoreSpan.textContent = `${confidencePct}%`;
            
            item.appendChild(nameSpan);
            item.appendChild(scoreSpan);
            predictionList.appendChild(item);
        });

        // Re-create icons for newly added elements
        lucide.createIcons();
    }
});
