import html2canvas from 'html2canvas';
import JSZip from 'jszip';

class AIApplicationBuilder {
    constructor() {
        this.currentProject = null;
        this.updateInterval = null;
        this.isBuilding = false;
        this.fileSystem = new FileSystemManager();
        this.interpreter = new ThreeLayerInterpreter();
        this.versionControl = new VersionControl();
        this.aiEngine = new AIEngine(this); // Pass builder instance to AIEngine
        this.promptInterpreter = new PromptInterpreter(this); // Pass builder instance
        
        this.initializeUI();
        this.bindEvents();
        this.loadProjects();
    }

    initializeUI() {
        // Initialize tab system
        this.setupTabs();
        
        // Initialize slider
        this.updateIntervalDisplay();
        
        // Initialize status
        this.updateAIStatus('Waiting for project...', 'Idle', 0);
        
        // Initialize logs
        this.addAILog('System initialized. Ready to build applications.');
    }

    setupTabs() {
        const tabs = document.querySelectorAll('.tab');
        const tabContents = document.querySelectorAll('.tab-content');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tabContents.forEach(tc => tc.classList.remove('active'));
                
                tab.classList.add('active');
                const targetTab = tab.dataset.tab + 'Tab';
                document.getElementById(targetTab).classList.add('active');
            });
        });
    }

    bindEvents() {
        // Slider updates
        document.getElementById('updateInterval').addEventListener('input', (e) => {
            this.updateIntervalDisplay();
        });

        document.getElementById('neverUpdate').addEventListener('change', (e) => {
            this.updateIntervalDisplay();
        });

        // Button events
        document.getElementById('startProject').addEventListener('click', () => {
            this.startNewProject();
        });

        document.getElementById('loadProject').addEventListener('click', () => {
            this.loadSelectedProject();
        });

        document.getElementById('forceUpdate').addEventListener('click', () => {
            this.forceUpdate();
        });

        document.getElementById('showAllFiles').addEventListener('click', () => {
            this.showAllFiles();
        });

        document.getElementById('runSandbox').addEventListener('click', () => {
            this.runSandboxTest();
        });

        document.getElementById('clearSandbox').addEventListener('click', () => {
            this.clearSandbox();
        });

        document.getElementById('exportProject').addEventListener('click', () => {
            this.exportProject();
        });
    }

    updateIntervalDisplay() {
        const slider = document.getElementById('updateInterval');
        const neverCheckbox = document.getElementById('neverUpdate');
        const display = document.getElementById('intervalDisplay');

        if (neverCheckbox.checked) {
            display.textContent = 'Never';
            this.clearUpdateInterval();
        } else {
            display.textContent = slider.value + 's';
            this.setUpdateInterval(parseInt(slider.value) * 1000);
        }
    }

    setUpdateInterval(ms) {
        this.clearUpdateInterval();
        if (this.currentProject && !this.isBuilding) {
            this.updateInterval = setInterval(() => {
                this.performUpdate();
            }, ms);
        }
    }

    clearUpdateInterval() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    async startNewProject() {
        const prompt = document.getElementById('userPrompt').value.trim();
        if (!prompt) {
            alert('Please enter a project description first.');
            return;
        }

        // Reset layer statuses
        ['prompt', 'html', 'css', 'js'].forEach(layer => this.updateLayerStatus(layer, '⏸️'));

        // First interpret the prompt to understand the project goals
        this.addAILog('Interpreting project requirements...');
        this.updateAIStatus('Analyzing project prompt...', 'Prompt Analysis', 5);
        this.updateLayerStatus('prompt', '⚙️');
        
        const promptAnalysis = await this.promptInterpreter.analyzePrompt(prompt);
        
        this.currentProject = {
            id: Date.now().toString(),
            prompt: prompt,
            promptAnalysis: promptAnalysis, // Store the analysis
            createdAt: new Date(),
            iterations: 0,
            assets: {}, // To store generated assets like images
            files: {},
            jsonStructures: {
                html: {},
                css: {},
                js: {}
            },
            currentScreenshot: null // Store current state screenshot
        };

        this.addAILog(`Project analysis complete: ${promptAnalysis.projectType} application`);
        this.addAILog(`Key features identified: ${promptAnalysis.features.join(', ')}`);
        this.updateLayerStatus('prompt', '✅');
        
        this.addAILog(`Starting new project: "${prompt.substring(0, 50)}..."`);
        this.updateAIStatus('Analyzing requirements...', 'Planning', 10);

        // Save to localStorage
        this.fileSystem.saveProject(this.currentProject);
        
        // Start the building process
        await this.performInitialBuild();
        
        // Set up auto-updates
        this.updateIntervalDisplay();
    }

    async performInitialBuild() {
        this.isBuilding = true;
        
        try {
            // Step 1: Generate HTML structure with retry logic
            this.updateAIStatus('Generating HTML structure...', 'HTML Layer', 25);
            let htmlJson;
            try {
                this.updateLayerStatus('html', '⚙️');
                htmlJson = await this.aiEngine.generateHTMLStructure(
                    this.currentProject.prompt, 
                    this.currentProject.promptAnalysis
                );
                this.currentProject.jsonStructures.html = htmlJson;
                this.displayJSON('html', htmlJson);
                this.updateLayerStatus('html', '✅');
            } catch (error) {
                this.addAILog(`Error generating HTML layer: ${error.message}. Retrying...`);
                await this.delay(1500);
                try {
                     htmlJson = await this.aiEngine.generateHTMLStructure(
                        this.currentProject.prompt, 
                        this.currentProject.promptAnalysis
                    );
                    this.currentProject.jsonStructures.html = htmlJson;
                    this.displayJSON('html', htmlJson);
                    this.updateLayerStatus('html', '✅');
                } catch (retryError) {
                    this.addAILog(`HTML layer failed on retry: ${retryError.message}. Using fallback.`);
                    this.updateLayerStatus('html', '⚠️');
                    htmlJson = this.aiEngine.generateFallbackHTML(this.currentProject.prompt, this.currentProject.promptAnalysis);
                    this.currentProject.jsonStructures.html = htmlJson;
                }
            }
            
            // Step 2: Generate CSS styles with retry logic
            this.updateAIStatus('Generating CSS styles...', 'CSS Layer', 50);
            let cssJson;
            try {
                this.updateLayerStatus('css', '⚙️');
                cssJson = await this.aiEngine.generateCSSStructure(
                    this.currentProject.prompt, 
                    htmlJson, 
                    this.currentProject.promptAnalysis
                );
                this.currentProject.jsonStructures.css = cssJson;
                this.displayJSON('css', cssJson);
                this.updateLayerStatus('css', '✅');
            } catch (error) {
                 this.addAILog(`Error generating CSS layer: ${error.message}. Retrying...`);
                 await this.delay(1500);
                 try {
                     cssJson = await this.aiEngine.generateCSSStructure(
                        this.currentProject.prompt, 
                        htmlJson, 
                        this.currentProject.promptAnalysis
                    );
                    this.currentProject.jsonStructures.css = cssJson;
                    this.displayJSON('css', cssJson);
                    this.updateLayerStatus('css', '✅');
                 } catch (retryError) {
                    this.addAILog(`CSS layer failed on retry: ${retryError.message}. Using fallback.`);
                    this.updateLayerStatus('css', '⚠️');
                    cssJson = this.aiEngine.generateFallbackCSS(this.currentProject.prompt, htmlJson, this.currentProject.promptAnalysis);
                    this.currentProject.jsonStructures.css = cssJson;
                 }
            }
            
            // Step 3: Generate JavaScript functionality with retry logic
            this.updateAIStatus('Generating JavaScript functionality...', 'JS Layer', 75);
            let jsJson;
            try {
                this.updateLayerStatus('js', '⚙️');
                jsJson = await this.aiEngine.generateJSStructure(
                    this.currentProject.prompt, 
                    htmlJson, 
                    cssJson, 
                    this.currentProject.promptAnalysis
                );
                this.currentProject.jsonStructures.js = jsJson;
                this.displayJSON('js', jsJson);
                this.updateLayerStatus('js', '✅');
            } catch(error) {
                this.addAILog(`Error generating JS layer: ${error.message}. Retrying...`);
                await this.delay(1500);
                try {
                    jsJson = await this.aiEngine.generateJSStructure(
                        this.currentProject.prompt, 
                        htmlJson, 
                        cssJson, 
                        this.currentProject.promptAnalysis
                    );
                    this.currentProject.jsonStructures.js = jsJson;
                    this.displayJSON('js', jsJson);
                    this.updateLayerStatus('js', '✅');
                } catch (retryError) {
                    this.addAILog(`JS layer failed on retry: ${retryError.message}. Using fallback.`);
                    this.updateLayerStatus('js', '⚠️');
                    jsJson = this.aiEngine.generateFallbackJS(this.currentProject.prompt, htmlJson, cssJson, this.currentProject.promptAnalysis);
                    this.currentProject.jsonStructures.js = jsJson;
                }
            }
            
            // Step 4: Interpret and generate code
            this.updateAIStatus('Interpreting JSON to code...', 'Interpreter', 90);
            await this.delay(500);
            
            const generatedCode = this.interpreter.interpretAll(
                this.currentProject.jsonStructures.html,
                this.currentProject.jsonStructures.css,
                this.currentProject.jsonStructures.js
            );
            
            this.displayGeneratedCode(generatedCode);
            this.updatePreview(generatedCode);
            
            // Step 5: Take screenshot of current state
            await this.delay(2000); // Wait longer for preview to fully load and render
            this.currentProject.currentScreenshot = await this.capturePreviewScreenshot();
            
            if (this.currentProject.currentScreenshot) {
                this.addAILog('Successfully captured initial application screenshot');
            } else {
                this.addAILog('Warning: Could not capture initial screenshot');
            }
            
            // Step 6: Complete
            this.updateLayerStatus('js', '✅');
            this.updateAIStatus('Initial build complete', 'Complete', 100);
            this.currentProject.iterations = 1;
            
            this.addAILog(`Initial build completed. Version 1.0 ready.`);
            this.versionControl.saveVersion(this.currentProject, generatedCode);
            this.updateVersionHistory();
            this.updateFileStructure();
            
        } catch (error) {
            this.addAILog(`Error during build: ${error.message}`);
            console.error("Build Error:", error);
            this.updateAIStatus('Build failed', 'Error', 0);
            // Reset statuses on major failure
            ['prompt', 'html', 'css', 'js'].forEach(layer => this.updateLayerStatus(layer, '❌'));
        } finally {
            this.isBuilding = false;
        }
    }

    async performUpdate() {
        if (this.isBuilding || !this.currentProject) return;
        
        this.isBuilding = true;
        this.currentProject.iterations++;
        // Reset layer statuses for the new iteration
        ['prompt', 'html', 'css', 'js'].forEach(layer => this.updateLayerStatus(layer, '⏸️'));
        
        const iterationNum = this.currentProject.iterations;
        
        try {
            // --- PHASE 1: ANALYSIS ---
            this.addAILog(`--- Iteration ${iterationNum}: Analysis Phase ---`);
            
            this.updateAIStatus('Planning next test...', 'Analysis', 10);
            const interactionToPerform = await this.promptInterpreter.decideNextInteraction(
                this.currentProject.promptAnalysis,
                this.currentProject.jsonStructures.html
            );

            if (interactionToPerform && interactionToPerform.action !== 'observe') {
                this.updateAIStatus(`Testing: ${interactionToPerform.action} on ${interactionToPerform.selector}`, 'Interaction', 20);
                await this.interactWithPreview(interactionToPerform);
            } else {
                 this.addAILog('Observing current state without interaction.');
            }
            await this.delay(1000);

            this.updateAIStatus('Capturing current state...', 'Analysis', 30);
            const currentScreenshot = await this.capturePreviewScreenshot();
            
            this.updateLayerStatus('prompt', '⚙️');
            this.updateAIStatus('Analyzing test results...', 'Prompt Analysis', 40);
            const stateAnalysis = await this.promptInterpreter.analyzeCurrentState(
                this.currentProject.promptAnalysis,
                currentScreenshot,
                this.currentProject.currentScreenshot, // previous state
                this.getFileStructure(),
                interactionToPerform
            );
            this.addAILog(`State analysis: ${stateAnalysis.status}`);
            this.addAILog(`Next focus: ${stateAnalysis.nextFocus}`);
            if (stateAnalysis.visualFeedback) this.addAILog(`Visual feedback: ${stateAnalysis.visualFeedback}`);
            this.updateLayerStatus('prompt', '✅');

            // --- PHASE 2: ASSET GENERATION ---
            this.addAILog(`--- Iteration ${iterationNum}: Asset Generation Phase ---`);
            if (stateAnalysis.needsNewImages && stateAnalysis.imageRequests && stateAnalysis.imageRequests.length > 0) {
                this.updateAIStatus(`Generating ${stateAnalysis.imageRequests.length} new asset(s)...`, 'Asset Generation', 50);
                this.addAILog(`State analysis requests ${stateAnalysis.imageRequests.length} new image(s).`);

                for (const request of stateAnalysis.imageRequests) {
                    const assetExists = Object.keys(this.currentProject.assets || {}).some(name => 
                        name.toLowerCase().includes(request.substring(0, 15).toLowerCase().replace(/[^a-z0-9]/g,'_'))
                    );
                    if (assetExists) {
                        this.addAILog(`Skipping generation for "${request}" as a similar asset already exists.`);
                        continue;
                    }
                    try {
                        const imageName = `${request.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20)}_${Date.now()}.png`;
                        const imageUrl = await this.aiEngine.generateImageAsset(request, true);
                        if (imageUrl) {
                            this.currentProject.assets[imageName] = imageUrl;
                            this.addAILog(`Generated and stored new asset: ${imageName}`);
                        }
                    } catch (error) {
                        this.addAILog(`Failed to generate image for request: "${request}". Error: ${error.message}`);
                    }
                }
                
                this.addAILog("Asset generation complete. Refocusing on implementation.");
                // Refocus the AI on implementing the new assets
                stateAnalysis.nextFocus = `Implement the newly generated asset(s) to fix the UI based on visual feedback: "${stateAnalysis.visualFeedback}"`;
                stateAnalysis.layersToUpdate = ['html', 'css']; // Ensure we update the relevant layers
            } else {
                this.addAILog("No new assets requested. Proceeding with improvements.");
            }

            // --- PHASE 3: IMPLEMENTATION & IMPROVEMENT ---
            this.addAILog(`--- Iteration ${iterationNum}: Implementation Phase ---`);
            this.updateAIStatus(`${stateAnalysis.nextFocus}...`, 'Updating', 60);
            
            const layersToUpdate = stateAnalysis.layersToUpdate || [];
            if (layersToUpdate.length > 0) {
                 for (const layer of layersToUpdate) {
                    try {
                        this.updateLayerStatus(layer, '⚙️');
                        await this.delay(600);
                        
                        this.currentProject.jsonStructures[layer] = await this.aiEngine.improveStructure(
                            layer, 
                            this.currentProject.jsonStructures[layer],
                            stateAnalysis.nextFocus,
                            this.currentProject.promptAnalysis,
                            stateAnalysis,
                            this.currentProject.assets
                        );
                        
                        this.displayJSON(layer, this.currentProject.jsonStructures[layer]);
                        this.updateLayerStatus(layer, '✅');
                    } catch (error) {
                        this.addAILog(`Error improving ${layer} layer: ${error.message}. Retrying...`);
                        await this.delay(1500);
                        try {
                            this.currentProject.jsonStructures[layer] = await this.aiEngine.improveStructure(
                                layer, 
                                this.currentProject.jsonStructures[layer],
                                stateAnalysis.nextFocus,
                                this.currentProject.promptAnalysis,
                                stateAnalysis,
                                this.currentProject.assets
                            );
                            this.displayJSON(layer, this.currentProject.jsonStructures[layer]);
                            this.updateLayerStatus(layer, '✅');
                        } catch (retryError) {
                            this.addAILog(`Failed to improve ${layer} on retry: ${retryError.message}. Skipping layer update.`);
                            this.updateLayerStatus(layer, '⚠️');
                        }
                    }
                }
            } else {
                 this.addAILog("Analysis indicates no code changes are needed for this iteration.");
            }
            
            // --- PHASE 4: BUILD ---
            this.addAILog(`--- Iteration ${iterationNum}: Build Phase ---`);
            this.updateAIStatus('Regenerating code...', 'Interpreter', 80);
            const generatedCode = this.interpreter.interpretAll(
                this.currentProject.jsonStructures.html,
                this.currentProject.jsonStructures.css,
                this.currentProject.jsonStructures.js
            );
            
            this.displayGeneratedCode(generatedCode);
            this.updatePreview(generatedCode);
            
            await this.delay(2000); // Wait for new preview to render
            this.currentProject.currentScreenshot = currentScreenshot; // Save the screenshot that was analyzed for the next comparison
            
            this.updateAIStatus(`Iteration ${iterationNum} complete`, 'Complete', 100);
            this.addAILog(`Iteration ${iterationNum} completed. The next iteration will verify the changes.`);
            
            this.versionControl.saveVersion(this.currentProject, generatedCode);
            this.updateVersionHistory();
            
        } catch (error) {
            this.addAILog(`Error in iteration ${iterationNum}: ${error.message}`);
            console.error(error);
            this.updateAIStatus('Update failed', 'Error', 0);
        } finally {
            this.isBuilding = false;
        }
    }

    forceUpdate() {
        if (!this.currentProject) {
            alert('No project is currently active.');
            return;
        }
        
        this.performUpdate();
    }

    updateAIStatus(task, layer, progress) {
        document.getElementById('currentTask').textContent = task;
        document.getElementById('currentLayer').textContent = layer;
        document.getElementById('progressFill').style.width = progress + '%';
        document.getElementById('progressText').textContent = progress + '%';
    }

    updateLayerStatus(layer, status) {
        const layerId = layer === 'prompt' ? 'promptLayerStatus' : `${layer}LayerStatus`;
        const element = document.getElementById(layerId);
        if (element) {
            element.textContent = status;
        }
    }

    addAILog(message) {
        const logsContainer = document.getElementById('aiLogs');
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        
        logEntry.innerHTML = `
            <div class="log-timestamp">${new Date().toLocaleTimeString()}</div>
            <div class="log-message">${message}</div>
        `;
        
        logsContainer.appendChild(logEntry);
        logsContainer.scrollTop = logsContainer.scrollHeight;
    }

    displayJSON(layer, jsonData) {
        const element = document.getElementById(`${layer}Json`);
        element.textContent = JSON.stringify(jsonData, null, 2);
    }

    displayGeneratedCode(code) {
        document.getElementById('generatedHtml').textContent = code.html;
        document.getElementById('generatedCss').textContent = code.css;
        document.getElementById('generatedJs').textContent = code.js;
    }

    updatePreview(code) {
        const previewFrame = document.getElementById('previewFrame');
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>${code.css}</style>
                <script>
                    // Grant access to the websim API for generated applications
                    window.websim = window.parent.websim;
                    // Disable alert()
                    window.alert = function(message) {
                        console.warn('Alert prevented:', message);
                        window.parent.postMessage({
                            type: 'sandbox-log',
                            logType: 'warn',
                            message: 'Alert prevented: ' + message
                        }, '*');
                    };
                </script>
            </head>
            <body>
                ${code.html}
                <script type="module">${code.js}</script>
            </body>
            </html>
        `;
        
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        previewFrame.src = url;
    }

    updateFileStructure() {
        const fileTree = document.getElementById('fileTree');
        if (!this.currentProject) {
            fileTree.innerHTML = '<div style="color: #999;">No project loaded</div>';
            return;
        }
        
        const fileStructureData = this.getFileStructure();
        fileTree.innerHTML = `
            <div>📁 ${fileStructureData.root || 'project'}/</div>
            ${fileStructureData.files.map(f => `<div style="margin-left: 20px;">📄 ${f}</div>`).join('')}
            ${Object.keys(fileStructureData.directories).map(d => `
                <div style="margin-left: 20px;">📁 ${d}/</div>
                ${fileStructureData.directories[d].map(f => `<div style="margin-left: 40px;">📄 ${f}</div>`).join('')}
            `).join('')}
        `;
    }

    getFileStructure() {
        if (!this.currentProject) {
            return { root: '', files: [], directories: {} };
        }
        return {
            root: `${this.currentProject.id}`,
            files: [
                'index.html',
                'styles.css',
                'script.js',
                'structure.json'
            ],
            directories: {
                'versions': [`v${this.currentProject.iterations || 1}.zip`],
                'assets': Object.keys(this.currentProject.assets || {})
            }
        };
    }

    updateVersionHistory() {
        const versionList = document.getElementById('versionList');
        const versions = this.versionControl.getVersions(this.currentProject.id);
        
        versionList.innerHTML = versions.map(version => `
            <div class="version-item" onclick="app.loadVersion('${version.id}')">
                <strong>Version ${version.version}</strong>
                <div style="font-size: 12px; color: #666;">${version.timestamp}</div>
                <div style="font-size: 11px; color: #999;">${version.description}</div>
            </div>
        `).join('');
    }

    loadVersion(versionId) {
        const version = this.versionControl.getVersion(versionId);
        if (version) {
            this.displayGeneratedCode(version.code);
            this.updatePreview(version.code);
            this.addAILog(`Loaded version ${version.version}`);
        }
    }

    showAllFiles() {
        this.updateFileStructure();
        this.addAILog('File structure refreshed');
    }

    runSandboxTest() {
        const code = {
            html: document.getElementById('generatedHtml').textContent,
            css: document.getElementById('generatedCss').textContent,
            js: document.getElementById('generatedJs').textContent
        };
        
        const sandboxFrame = document.getElementById('sandboxFrame');
        const logOutput = document.getElementById('logOutput');
        
        // Clear previous logs
        logOutput.innerHTML = '';
        
        // Add console capture to the sandbox
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>${code.css}</style>
                <script>
                    // Capture console output
                    const originalLog = console.log;
                    const originalError = console.error;
                    const originalWarn = console.warn;
                    
                    function postMessage(type, message) {
                        window.parent.postMessage({
                            type: 'sandbox-log',
                            logType: type,
                            message: message
                        }, '*');
                    }
                    
                    console.log = function(...args) {
                        originalLog.apply(console, args);
                        postMessage('log', args.join(' '));
                    };
                    
                    console.error = function(...args) {
                        originalError.apply(console, args);
                        postMessage('error', args.join(' '));
                    };
                    
                    console.warn = function(...args) {
                        originalWarn.apply(console, args);
                        postMessage('warn', args.join(' '));
                    };

                    // Disable alert()
                    window.alert = function(message) {
                        console.warn('Alert prevented:', message);
                        postMessage('warn', 'Alert prevented: ' + message);
                    };
                    
                    window.onerror = function(msg, url, line, col, error) {
                        postMessage('error', \`\${msg} at line \${line}\`);
                    };
                    
                    // The rest of the script is now in a separate tag
                </script>
            </head>
            <body>
                ${code.html}
                <script>
                    try {
                        ${code.js}
                    } catch (error) {
                        postMessage('error', error.message);
                    }
                </script>
            </body>
            </html>
        `;
        
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        sandboxFrame.src = url;
        
        this.addAILog('Running sandbox test...');
    }

    clearSandbox() {
        document.getElementById('sandboxFrame').src = 'about:blank';
        document.getElementById('logOutput').innerHTML = '';
        this.addAILog('Sandbox cleared');
    }

    async exportProject() {
        if (!this.currentProject) {
            alert('No project to export');
            return;
        }
        this.addAILog('Exporting project...');

        try {
            const zip = new JSZip();
            const projectFolder = zip.folder(`project-${this.currentProject.id}`);
            
            // Get latest code
            const versions = this.versionControl.getVersions(this.currentProject.id);
            const latestVersion = versions[versions.length - 1];
            
            if (!latestVersion) {
                this.addAILog('No versions found to export.');
                alert('No versions found to export.');
                return;
            }

            const code = latestVersion.code;
            const fullHtml = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${this.currentProject.prompt.substring(0, 30)}</title>
                <link rel="stylesheet" href="styles.css">
            </head>
            <body>
                ${code.html}
                <script type="module" src="script.js"></script>
            </body>
            </html>`;
            
            projectFolder.file("index.html", fullHtml);
            projectFolder.file("styles.css", code.css);
            projectFolder.file("script.js", code.js);
            
            const assetsFolder = projectFolder.folder("assets");
            if (this.currentProject.assets) {
                for (const [name, url] of Object.entries(this.currentProject.assets)) {
                    try {
                        const response = await fetch(url);
                        const blob = await response.blob();
                        assetsFolder.file(name, blob);
                    } catch (e) {
                         this.addAILog(`Could not fetch asset ${name}, skipping.`);
                         console.error(`Could not fetch asset ${name}:`, e);
                    }
                }
            }

            const content = await zip.generateAsync({ type: "blob" });
            const url = URL.createObjectURL(content);
            const a = document.createElement('a');
            a.href = url;
            a.download = `project-${this.currentProject.id}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.addAILog('Project exported successfully as a ZIP file.');

        } catch (error) {
            this.addAILog(`Project export failed: ${error.message}`);
            console.error("Export Error:", error);
            alert('An error occurred during export. Check logs for details.');
        }
    }

    loadProjects() {
        this.populateProjectSelector();
    }

    populateProjectSelector() {
        const projects = this.fileSystem.loadProjects();
        const selector = document.getElementById('projectSelector');
        selector.innerHTML = '<option value="">-- Select a project --</option>'; // Reset

        if (projects.length > 0) {
            this.addAILog(`Found ${projects.length} saved project(s).`);
            projects.forEach(project => {
                const option = document.createElement('option');
                option.value = project.id;
                option.textContent = `${project.prompt.substring(0, 40)}... (id: ${project.id})`;
                selector.appendChild(option);
            });
        }
    }
    
    loadSelectedProject() {
        const projectId = document.getElementById('projectSelector').value;
        if (!projectId) {
            alert('Please select a project to load.');
            return;
        }

        const project = this.fileSystem.getProjectById(projectId);
        if (!project) {
            alert('Failed to load project. It may have been deleted.');
            this.populateProjectSelector(); // Refresh list
            return;
        }
        
        this.currentProject = project;

        // Restore UI state
        document.getElementById('userPrompt').value = this.currentProject.prompt;

        this.displayJSON('html', this.currentProject.jsonStructures.html);
        this.displayJSON('css', this.currentProject.jsonStructures.css);
        this.displayJSON('js', this.currentProject.jsonStructures.js);

        const versions = this.versionControl.getVersions(this.currentProject.id);
        if (versions.length > 0) {
            const latestVersion = versions[versions.length - 1];
            this.displayGeneratedCode(latestVersion.code);
            this.updatePreview(latestVersion.code);
        } else {
            // Handle case where project exists but has no saved versions
             this.displayGeneratedCode({ html: '', css: '', js: '' });
             this.updatePreview({ html: '<!-- No versions found for this project. -->', css: '', js: '' });
        }
        
        this.updateFileStructure();
        this.updateVersionHistory();
        this.updateAIStatus('Project Loaded', 'Idle', 100);
        this.setUpdateInterval(parseInt(document.getElementById('updateInterval').value) * 1000);

        this.addAILog(`Project "${this.currentProject.prompt.substring(0, 30)}..." loaded successfully.`);
    }

    async interactWithPreview(interaction) {
        if (!interaction || interaction.action === 'observe') {
            this.addAILog('Observing current state without interaction.');
            return true;
        }
    
        const { action, selector, value } = interaction;
        this.addAILog(`Attempting interaction: ${action} on "${selector}" with value "${value || ''}"`);
    
        const previewFrame = document.getElementById('previewFrame');
        if (!previewFrame.contentWindow || !previewFrame.contentWindow.document) {
            this.addAILog('Preview content not ready for interaction.');
            return false;
        }
    
        const doc = previewFrame.contentWindow.document;
        let element;
        try {
            element = doc.querySelector(selector);
        } catch(e) {
            this.addAILog(`Interaction failed: Invalid selector "${selector}".`);
            return false;
        }
    
        if (!element) {
            this.addAILog(`Interaction failed: Element with selector "${selector}" not found.`);
            return false;
        }
    
        try {
            // Ensure element is visible
            element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
            await this.delay(300); // Wait for scroll

            switch (action) {
                case 'click':
                    element.focus();
                    await this.delay(50);
                    element.click();
                    break;
                case 'type':
                    element.focus();
                    await this.delay(50);
                    element.value = value;
                    element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
                    element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
                    element.blur();
                    break;
                case 'scroll':
                    const target = selector === 'window' ? doc.documentElement : element;
                    if (value === 'down') {
                        target.scrollTop = target.scrollHeight;
                    } else if (value === 'up') {
                        target.scrollTop = 0;
                    } else if (typeof value === 'number') {
                        target.scrollTop = value;
                    }
                    break;
                default:
                    this.addAILog(`Unknown interaction action: ${action}`);
                    return false;
            }
            
            this.addAILog(`Successfully performed ${action} on "${selector}".`);
            await this.delay(500); // Wait for DOM to react
            return true;
        } catch (error) {
            this.addAILog(`Error during interaction on "${selector}": ${error.message}`);
            console.error("Interaction Error:", error);
            return false;
        }
    }

    async capturePreviewScreenshot() {
        try {
            const previewFrame = document.getElementById('previewFrame');
            
            // Ensure the iframe and its content are accessible
            if (!previewFrame.contentWindow || !previewFrame.contentWindow.document.body || !previewFrame.contentWindow.document.head) {
                console.warn('Preview frame content not accessible for screenshot.');
                return this.createFallbackScreenshot('Preview Not Ready');
            }

            const iframeDoc = previewFrame.contentWindow.document;

            // Use html2canvas to capture the content of the iframe's entire documentElement (<html>)
            const canvas = await html2canvas(iframeDoc.documentElement, {
                scale: 1,
                useCORS: true, // Important for external resources if any
                allowTaint: true,
                logging: false, // Turn off verbose logging from html2canvas
                onclone: (clonedDoc) => {
                    // Since we are capturing the documentElement, we no longer need to manually copy styles.
                    // The cloned document should already have the head and styles.
                    // This can be used for debugging if needed.
                    console.log('html2canvas onclone event fired.');
                }
            });
            
            return canvas.toDataURL('image/png');

        } catch (error) {
            console.error('Error capturing preview screenshot with html2canvas:', error);
            // Fallback: create a simple placeholder image
            return this.createFallbackScreenshot('Preview Capture Failed');
        }
    }

    createFallbackScreenshot(message) {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#f5f5f5';
        ctx.fillRect(0, 0, 800, 600);
        ctx.fillStyle = '#999';
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(message, 400, 300);
        
        return canvas.toDataURL('image/png');
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// File System Manager
class FileSystemManager {
    constructor() {
        this.storageKey = 'ai-builder-projects';
    }

    saveProject(project) {
        const projects = this.loadProjects();
        const existingIndex = projects.findIndex(p => p.id === project.id);
        
        if (existingIndex >= 0) {
            projects[existingIndex] = project;
        } else {
            projects.push(project);
        }
        
        localStorage.setItem(this.storageKey, JSON.stringify(projects));
    }

    loadProjects() {
        const stored = localStorage.getItem(this.storageKey);
        return stored ? JSON.parse(stored) : [];
    }

    getProjectById(projectId) {
        const projects = this.loadProjects();
        return projects.find(p => p.id === projectId) || null;
    }

    deleteProject(projectId) {
        const projects = this.loadProjects();
        const filtered = projects.filter(p => p.id !== projectId);
        localStorage.setItem(this.storageKey, JSON.stringify(filtered));
    }
}

// Three Layer Interpreter
class ThreeLayerInterpreter {
    interpretAll(htmlJson, cssJson, jsJson) {
        return {
            html: this.interpretHTML(htmlJson),
            css: this.interpretCSS(cssJson),
            js: this.interpretJS(jsJson)
        };
    }

    interpretHTML(jsonStructure) {
        if (!jsonStructure.elements) return '<div>No content generated</div>';
        
        return jsonStructure.elements.map(element => {
            return this.renderElement(element);
        }).join('\n');
    }

    renderElement(element) {
        const attrs = element.attributes ? 
            Object.entries(element.attributes)
                .map(([key, value]) => `${key}="${value}"`)
                .join(' ') : '';
        
        if (element.selfClosing) {
            return `<${element.tag} ${attrs} />`;
        }
        
        const content = element.children ? 
            element.children.map(child => 
                typeof child === 'string' ? child : this.renderElement(child)
            ).join('') : (element.content || '');
        
        return `<${element.tag} ${attrs}>${content}</${element.tag}>`;
    }

    interpretCSS(jsonStructure) {
        if (!jsonStructure.styles) return '/* No styles generated */';
        
        return jsonStructure.styles.map(style => {
            const properties = Object.entries(style.properties)
                .map(([prop, value]) => `  ${prop}: ${value};`)
                .join('\n');
            
            return `${style.selector} {\n${properties}\n}`;
        }).join('\n\n');
    }

    interpretJS(jsonStructure) {
        if (!jsonStructure.functions) return '// No JavaScript generated';
        
        return jsonStructure.functions.map(func => {
            return `function ${func.name}(${func.params.join(', ')}) {\n  ${func.body}\n}`;
        }).join('\n\n') + '\n\n' + (jsonStructure.init || '');
    }
}

// Version Control System
class VersionControl {
    constructor() {
        this.storageKey = 'ai-builder-versions';
    }

    saveVersion(project, generatedCode) {
        const versions = this.getAllVersions();
        const projectVersions = versions[project.id] || [];
        
        const version = {
            id: `${project.id}-v${project.iterations}`,
            projectId: project.id,
            version: project.iterations,
            timestamp: new Date().toLocaleString(),
            description: `Iteration ${project.iterations}`,
            code: generatedCode,
            jsonStructures: { ...project.jsonStructures }
        };
        
        projectVersions.push(version);
        versions[project.id] = projectVersions;
        
        localStorage.setItem(this.storageKey, JSON.stringify(versions));
    }

    getVersions(projectId) {
        const versions = this.getAllVersions();
        return versions[projectId] || [];
    }

    getVersion(versionId) {
        const versions = this.getAllVersions();
        for (const projectVersions of Object.values(versions)) {
            const version = projectVersions.find(v => v.id === versionId);
            if (version) return version;
        }
        return null;
    }

    getAllVersions() {
        const stored = localStorage.getItem(this.storageKey);
        return stored ? JSON.parse(stored) : {};
    }
}

// New Prompt Interpreter class
class PromptInterpreter {
    constructor(builderInstance) {
        this.builder = builderInstance;
    }
    
    addAILog(message) {
        if (this.builder) {
            this.builder.addAILog(message);
        } else {
            console.log(`[PromptInterpreter Log] ${message}`);
        }
    }

    async analyzePrompt(prompt) {
        try {
            // Use AI to analyze the prompt and extract key information
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `Analyze the user's project prompt and extract key information.
Respond with JSON following this schema:
{
  projectType: string (e.g., "todo app", "calculator", "game", "dashboard"),
  features: string[] (list of key features requested),
  complexity: "simple" | "medium" | "complex",
  primaryGoal: string (main objective),
  targetAudience: string,
  designStyle: string (if mentioned),
  technicalRequirements: string[],
  needsImages: boolean (if images/icons would enhance the app),
  suggestedImages: string[] (descriptions of useful images),
  needsAI_API: boolean (if the app's function requires real-time AI generation),
  reasonForAI_API: string (why the AI API is needed),
  expectedVisualOutcome: string (describe what the final app should look like)
}`
                    },
                    {
                        role: "user",
                        content: `Please analyze this project request: ${prompt}

Think about what the final application should look like visually and functionally.`
                    }
                ],
                json: true
            });
            
            const result = JSON.parse(completion.content);
            
            // Add visual expectation logging
            if (result.expectedVisualOutcome) {
                console.log('Expected visual outcome:', result.expectedVisualOutcome);
            }
            
            return result;
        } catch (error) {
            console.error('Error analyzing prompt:', error);
            // Fallback analysis
            return {
                projectType: this.detectProjectType(prompt),
                features: this.extractFeatures(prompt),
                complexity: "medium",
                primaryGoal: "Create a functional web application",
                targetAudience: "general users",
                designStyle: "modern",
                technicalRequirements: [],
                needsImages: true,
                suggestedImages: ["app icon", "background pattern"],
                needsAI_API: false,
                reasonForAI_API: "",
                expectedVisualOutcome: "A clean, functional web application"
            };
        }
    }
    
    detectProjectType(prompt) {
        const lowercasePrompt = prompt.toLowerCase();
        if (lowercasePrompt.includes('todo') || lowercasePrompt.includes('task')) return 'todo app';
        if (lowercasePrompt.includes('calculator')) return 'calculator';
        if (lowercasePrompt.includes('game')) return 'game';
        if (lowercasePrompt.includes('dashboard')) return 'dashboard';
        if (lowercasePrompt.includes('form')) return 'form';
        return 'web application';
    }
    
    extractFeatures(prompt) {
        const features = [];
        const lowercasePrompt = prompt.toLowerCase();
        
        if (lowercasePrompt.includes('add') || lowercasePrompt.includes('create')) features.push('add items');
        if (lowercasePrompt.includes('delete') || lowercasePrompt.includes('remove')) features.push('delete items');
        if (lowercasePrompt.includes('edit') || lowercasePrompt.includes('update')) features.push('edit items');
        if (lowercasePrompt.includes('search') || lowercasePrompt.includes('find')) features.push('search');
        if (lowercasePrompt.includes('save') || lowercasePrompt.includes('storage')) features.push('data persistence');
        
        return features.length > 0 ? features : ['basic functionality'];
    }
    
    async decideNextInteraction(promptAnalysis, htmlStructure) {
        try {
            this.addAILog('AI is deciding on the next interaction...');
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are an automated testing assistant. Your goal is to decide the next user interaction to perform on a web application to test its features.
Based on the project goals and the current HTML structure, suggest a single, specific action to take.
The available actions are: 'click', 'type', 'scroll', or 'observe' (if no interaction is needed yet or if you are assessing the initial layout).
- For 'type', provide a 'value' to type into the element (e.g., "a new task").
- For 'scroll', 'value' can be 'down' or 'up' for the whole page.
- Focus on testing one feature at a time. Pick a logical next step. For example, if there's an input and a button, try typing in the input first.

Respond with JSON following this schema and nothing else:
{
  "action": "click" | "type" | "scroll" | "observe",
  "selector": "css_selector" | null,
  "value": "string" | null
}`
                    },
                    {
                        role: "user",
                        content: `Project Analysis: ${JSON.stringify(promptAnalysis, null, 2)}
                                  
Current HTML Structure: ${JSON.stringify(htmlStructure, null, 2)}
                                  
What is the next single interaction to perform to test the application?`
                    }
                ],
                json: true
            });
            const result = JSON.parse(completion.content);
            this.addAILog(`AI decided on action: ${result.action} on selector: ${result.selector || 'N/A'}`);
            return result;
        } catch(error) {
            console.error('Error deciding next interaction:', error);
            this.addAILog(`Error deciding interaction: ${error.message}. Defaulting to 'observe'.`);
            return { action: 'observe', selector: null, value: null };
        }
    }
    
    async analyzeCurrentState(promptAnalysis, currentScreenshot, previousScreenshot, fileStructure, interaction) {
        try {
            const messages = [
                {
                    role: "system",
                    content: `You are an expert software developer analyzing the state of a web application being built.
You will be shown project goals, available assets, the last interaction, and a screenshot of the result.
Your task is to:
1.  Analyze the visual output in the screenshot. Look for broken image icons or placeholders that should be images.
2.  Compare the visual state to the project goals.
3.  Check the list of available assets. If an image is broken or missing, but a suitable one exists in the assets, your 'nextFocus' should be to implement it.
4.  Only if a required image is missing AND no suitable asset exists, request a NEW one by setting "needsNewImages" to true and describing it in "imageRequests". Do not re-request existing assets.
5.  Identify the single most important thing to work on next (the 'nextFocus'). This could be fixing a bug, adding a feature, improving styling, or implementing an existing asset.
6.  Decide which code layers ('html', 'css', 'js') need to be updated to achieve this focus.

Respond with JSON following this schema and no other text:
{
  "status": "string (brief assessment of current state)",
  "nextFocus": "string (what to work on next, e.g., 'Implement the logo image' or 'Style the main button')",
  "progressLevel": "number (0-100, how close to goals)",
  "layersToUpdate": ["html" | "css" | "js"],
  "specificImprovements": ["specific things to fix/add"],
  "needsNewImages": "boolean (true ONLY if a new, non-existing image is needed)",
  "imageRequests": ["descriptions of NEW images needed"],
  "visualFeedback": "string (what you see in the screenshot, e.g., 'The logo is a broken image icon.')"
}`
                },
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: `**Project Goals:** ${JSON.stringify(promptAnalysis, null, 2)}

**Available Assets:** ${JSON.stringify(this.builder.currentProject.assets || {}, null, 2)}

**Last Interaction Performed:** ${JSON.stringify(interaction, null, 2)}

Please analyze the application state in the following screenshot and suggest the next steps.`
                        }
                    ]
                }
            ];
            
            // Add current screenshot if available
            if (currentScreenshot) {
                messages[1].content.push({
                    type: "text",
                    text: "**Current application state (screenshot):**"
                });
                messages[1].content.push({
                    type: "image_url",
                    image_url: { url: currentScreenshot }
                });
            }
            
            const completion = await websim.chat.completions.create({
                messages: messages,
                json: true
            });
            
            const result = JSON.parse(completion.content);
            this.addAILog(`Visual feedback from AI: ${result.visualFeedback || 'No specific feedback.'}`);
            
            return result;
        } catch (error) {
            console.error('Error analyzing current state:', error);
            this.addAILog(`Error in state analysis: ${error.message}`);
            // Fallback analysis
            return {
                status: "Continuing development",
                nextFocus: "Improve user interface",
                progressLevel: 60,
                layersToUpdate: ["css"],
                specificImprovements: ["Better styling", "Enhanced interactions"],
                needsNewImages: false,
                imageRequests: [],
                visualFeedback: "Unable to analyze screenshot"
            };
        }
    }
}

// AI Engine (Mock)
class AIEngine {
    constructor(builderInstance) {
        this.builder = builderInstance;
    }

    addAILog(message) {
        if (this.builder) {
            this.builder.addAILog(message);
        } else {
            console.log(`[AIEngine Log] ${message}`);
        }
    }

    async generateHTMLStructure(prompt, promptAnalysis = null) {
        await this.delay(500);
        
        try {
            // Use AI to generate more sophisticated HTML
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `Generate a comprehensive HTML structure for a web application.

Respond with JSON following this schema:
{
  elements: [
    {
      tag: string,
      attributes: object (optional),
      content: string (optional),
      children: array (optional),
      selfClosing: boolean (optional)
    }
  ],
  projectType: string,
  features: string[],
  generatedImages: string[] (descriptions of images you included)
}

Create semantic, accessible HTML with proper structure. Instead of placeholders, use descriptive alt text and a generic class for images that will be generated by the system, like class="ai-generated-image". The system will replace these with real images.`
                    },
                    {
                        role: "user",
                        content: `Create HTML structure for: ${prompt}

Project Analysis: ${JSON.stringify(promptAnalysis, null, 2)}`
                    }
                ],
                json: true
            });
            
            const result = JSON.parse(completion.content);
            
            // Add image generation to HTML structure if needed
            if (promptAnalysis && promptAnalysis.needsImages && promptAnalysis.suggestedImages && promptAnalysis.suggestedImages.length > 0) {
                this.addAILog(`Initial prompt suggests ${promptAnalysis.suggestedImages.length} image(s). Generating...`);
                for (const imagePrompt of promptAnalysis.suggestedImages) {
                    try {
                        const imageUrl = await this.generateImageAsset(imagePrompt, true);
                        if (imageUrl) {
                           const imageName = `${imagePrompt.replace(/[^a-zA-Z0-9]/g, '_').substring(0,20)}.png`;
                           this.builder.currentProject.assets[imageName] = imageUrl;
                           
                           // Add an image tag to the HTML structure
                           const imageElement = {
                               tag: 'img',
                               attributes: { src: imageUrl, alt: imagePrompt, class: 'ai-generated-image' },
                               selfClosing: true
                           };
                           // A simple way to add it to the header if it exists
                           const header = result.elements.find(el => el.tag === 'div')?.children?.find(c => c.tag === 'header');
                           if(header && header.children) {
                               header.children.unshift(imageElement);
                           } else {
                               result.elements.unshift(imageElement);
                           }
                           this.addAILog(`Generated and added image for: ${imagePrompt}`);
                        }
                    } catch (error) {
                        this.addAILog(`Failed to generate initial image for "${imagePrompt}". Error: ${error.message}`);
                    }
                }
            }

            return result;
        } catch (error) {
            console.error('Error generating HTML:', error);
            // Fallback generation
            return this.generateFallbackHTML(prompt, promptAnalysis);
        }
    }
    
    generateFallbackHTML(prompt, promptAnalysis = null) {
        // Use prompt analysis to generate more targeted HTML
        const projectType = promptAnalysis?.projectType || this.detectProjectType(prompt);
        const features = promptAnalysis?.features || [];
        
        const elements = [];
        
        if (projectType.includes('todo') || projectType.includes('task')) {
            elements.push(
                {
                    tag: 'div',
                    attributes: { class: 'todo-app', id: 'app' },
                    children: [
                        {
                            tag: 'header',
                            attributes: { class: 'app-header' },
                            children: [
                                {
                                    tag: 'h1',
                                    content: promptAnalysis?.primaryGoal || 'Todo List',
                                    attributes: { class: 'app-title' }
                                }
                            ]
                        },
                        {
                            tag: 'div',
                            attributes: { class: 'input-section' },
                            children: [
                                {
                                    tag: 'input',
                                    attributes: { 
                                        type: 'text', 
                                        id: 'taskInput',
                                        class: 'task-input',
                                        placeholder: 'Add a new task...'
                                    },
                                    selfClosing: true
                                },
                                {
                                    tag: 'button',
                                    attributes: { id: 'addBtn', class: 'add-button' },
                                    content: 'Add Task'
                                }
                            ]
                        },
                        {
                            tag: 'ul',
                            attributes: { id: 'taskList', class: 'task-list' },
                            children: []
                        }
                    ]
                }
            );
        } else if (projectType.includes('calculator')) {
            elements.push({
                tag: 'div',
                attributes: { class: 'calculator', id: 'calculator' },
                children: [
                    {
                        tag: 'div',
                        attributes: { class: 'display' },
                        children: [
                            {
                                tag: 'input',
                                attributes: { 
                                    type: 'text', 
                                    id: 'display',
                                    readonly: true,
                                    value: '0'
                                },
                                selfClosing: true
                            }
                        ]
                    },
                    {
                        tag: 'div',
                        attributes: { class: 'buttons' },
                        children: this.generateCalculatorButtons()
                    }
                ]
            });
        } else {
            // Generate based on prompt analysis
            const title = promptAnalysis?.primaryGoal || 'My Application';
            elements.push({
                tag: 'div',
                attributes: { class: 'app-container', id: 'app' },
                children: [
                    {
                        tag: 'header',
                        attributes: { class: 'app-header' },
                        children: [
                            {
                                tag: 'img',
                                attributes: { 
                                    src: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA0OCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4IiByeD0iOCIgZmlsbD0iIzY2N0VFQSIvPgo8cGF0aCBkPSJNMTQgMjRMMjAgMzBMMzQgMTYiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+CjwvZGl2Ij4KPC9zdmc+'
                                    },
                                    selfClosing: true
                                },
                                {
                                    tag: 'h1',
                                    content: title,
                                    attributes: { class: 'app-title' }
                                }
                            ]
                        },
                        {
                            tag: 'main',
                            attributes: { class: 'app-main' },
                            children: [
                                {
                                    tag: 'p',
                                    content: `Welcome to your ${projectType}!`,
                                    attributes: { class: 'welcome-text' }
                                }
                            ]
                        }
                    ]
                });
        }
        
        return { elements, projectType, features, generatedImages: ['app icon'] };
    }

    detectProjectType(prompt) {
        const lowercasePrompt = prompt.toLowerCase();
        if (lowercasePrompt.includes('todo') || lowercasePrompt.includes('task')) return 'todo app';
        if (lowercasePrompt.includes('calculator')) return 'calculator';
        if (lowercasePrompt.includes('game')) return 'game';
        if (lowercasePrompt.includes('dashboard')) return 'dashboard';
        if (lowercasePrompt.includes('form')) return 'form';
        return 'web application';
    }

    generateCalculatorButtons() {
        const buttons = [
            'C', '±', '%', '÷',
            '7', '8', '9', '×',
            '4', '5', '6', '−',
            '1', '2', '3', '+',
            '0', '.', '='
        ];
        
        return buttons.map(btn => ({
            tag: 'button',
            content: btn,
            attributes: { 
                class: `calc-btn ${isNaN(btn) && btn !== '.' ? 'operator' : 'number'}`,
                'data-value': btn
            }
        }));
    }

    async generateCSSStructure(prompt, htmlJson, promptAnalysis = null) {
        await this.delay(400);
        
        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `Generate comprehensive CSS styles for the web application.

Respond with JSON following this schema:
{
  styles: [
    {
      selector: string,
      properties: object
    }
  ],
  designStyle: string,
  projectType: string,
  colorScheme: object
}

Create modern, responsive CSS with:
- Clean, contemporary design
- Smooth animations and transitions
- Proper spacing and typography
- Mobile-friendly responsive design
- Accessible color contrasts`
                    },
                    {
                        role: "user",
                        content: `Create CSS for: ${prompt}

HTML Structure: ${JSON.stringify(htmlJson, null, 2)}
Project Analysis: ${JSON.stringify(promptAnalysis, null, 2)}`
                    }
                ],
                json: true
            });
            
            return JSON.parse(completion.content);
        } catch (error) {
            console.error('Error generating CSS:', error);
            return this.generateFallbackCSS(prompt, htmlJson, promptAnalysis);
        }
    }
    
    generateFallbackCSS(prompt, htmlJson, promptAnalysis = null) {
        const styles = [];
        const designStyle = promptAnalysis?.designStyle || 'modern';
        const projectType = promptAnalysis?.projectType || this.detectProjectType(prompt);
        
        // Base styles adapted to design preference
        const baseColors = designStyle.includes('dark') ? 
            { bg: '#1a1a1a', text: '#ffffff', accent: '#667eea' } :
            { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', text: '#333', accent: '#667eea' };
        
        styles.push({
            selector: 'body',
            properties: {
                'font-family': '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                'margin': '0',
                'padding': '20px',
                'background': baseColors.bg,
                'color': baseColors.text,
                'min-height': '100vh'
            }
        });

        // Add icon styling
        styles.push({
            selector: '.app-icon',
            properties: {
                'width': '48px',
                'height': '48px',
                'margin-right': '15px',
                'border-radius': '8px'
            }
        });

        styles.push({
            selector: '.app-header',
            properties: {
                'display': 'flex',
                'align-items': 'center',
                'margin-bottom': '30px',
                'padding': '20px',
                'background': 'rgba(255, 255, 255, 0.1)',
                'border-radius': '15px',
                'backdrop-filter': 'blur(10px)'
            }
        });

        if (projectType.includes('todo')) {
            styles.push(
                {
                    selector: '.todo-app',
                    properties: {
                        'max-width': '600px',
                        'margin': '0 auto',
                        'background': 'rgba(255, 255, 255, 0.95)',
                        'border-radius': '20px',
                        'padding': '30px',
                        'box-shadow': '0 20px 40px rgba(0,0,0,0.1)',
                        'backdrop-filter': 'blur(10px)'
                    }
                },
                {
                    selector: '.app-title',
                    properties: {
                        'color': '#333',
                        'margin': '0',
                        'font-size': '2rem',
                        'font-weight': '700'
                    }
                },
                {
                    selector: '.input-section',
                    properties: {
                        'display': 'flex',
                        'gap': '15px',
                        'margin-bottom': '30px',
                        'padding': '20px',
                        'background': 'rgba(102, 126, 234, 0.1)',
                        'border-radius': '15px'
                    }
                },
                {
                    selector: '.task-input',
                    properties: {
                        'flex': '1',
                        'padding': '15px',
                        'border': '2px solid transparent',
                        'border-radius': '10px',
                        'font-size': '16px',
                        'background': 'white',
                        'transition': 'all 0.3s ease'
                    }
                },
                {
                    selector: '.task-input:focus',
                    properties: {
                        'outline': 'none',
                        'border-color': '#667eea',
                        'box-shadow': '0 0 20px rgba(102, 126, 234, 0.3)'
                    }
                },
                {
                    selector: '.add-button',
                    properties: {
                        'padding': '15px 25px',
                        'background': 'linear-gradient(45deg, #667eea, #764ba2)',
                        'color': 'white',
                        'border': 'none',
                        'border-radius': '10px',
                        'cursor': 'pointer',
                        'font-size': '16px',
                        'font-weight': '600',
                        'transition': 'all 0.3s ease'
                    }
                },
                {
                    selector: '.add-button:hover',
                    properties: {
                        'transform': 'translateY(-2px)',
                        'box-shadow': '0 10px 25px rgba(102, 126, 234, 0.4)'
                    }
                },
                {
                    selector: '.task-list',
                    properties: {
                        'list-style': 'none',
                        'padding': '0'
                    }
                }
            );
        } else if (projectType.includes('calculator')) {
            styles.push(
                {
                    selector: '.calculator',
                    properties: {
                        'max-width': '350px',
                        'margin': '50px auto',
                        'background': 'rgba(0, 0, 0, 0.9)',
                        'border-radius': '20px',
                        'padding': '30px',
                        'box-shadow': '0 20px 40px rgba(0,0,0,0.3)',
                        'backdrop-filter': 'blur(10px)'
                    }
                },
                {
                    selector: '.display input',
                    properties: {
                        'width': '100%',
                        'height': '80px',
                        'font-size': '32px',
                        'text-align': 'right',
                        'padding': '0 20px',
                        'border': 'none',
                        'background': '#000',
                        'color': 'white',
                        'border-radius': '10px',
                        'margin-bottom': '25px',
                        'font-family': 'SF Mono, Monaco, monospace'
                    }
                },
                {
                    selector: '.buttons',
                    properties: {
                        'display': 'grid',
                        'grid-template-columns': 'repeat(4, 1fr)',
                        'gap': '15px'
                    }
                },
                {
                    selector: '.calc-btn',
                    properties: {
                        'height': '70px',
                        'font-size': '24px',
                        'border': 'none',
                        'border-radius': '10px',
                        'cursor': 'pointer',
                        'font-weight': '600',
                        'transition': 'all 0.2s ease'
                    }
                },
                {
                    selector: '.calc-btn.number',
                    properties: {
                        'background': '#333',
                        'color': 'white'
                    }
                },
                {
                    selector: '.calc-btn.operator',
                    properties: {
                        'background': 'linear-gradient(45deg, #667eea, #764ba2)',
                        'color': 'white'
                    }
                },
                {
                    selector: '.calc-btn:hover',
                    properties: {
                        'transform': 'scale(0.95)',
                        'opacity': '0.8'
                    }
                }
            );
        }
        
        return { styles, designStyle, projectType, colorScheme: baseColors };
    }

    async generateJSStructure(prompt, htmlJson, cssJson, promptAnalysis = null) {
        await this.delay(300);
        
        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `Generate comprehensive JavaScript functionality for the web application.

Respond with JSON following this schema:
{
  functions: [
    {
      name: string,
      params: string[],
      body: string
    }
  ],
  init: string,
  features: string[],
  projectType: string
}

Create modern, functional JavaScript with:
- Event handling
- DOM manipulation
- Data management
- User interactions
- Error handling
- Modern ES6+ syntax
- If the application's functionality requires generating images or other AI features on the fly (e.g., a button that creates a new picture), you MUST use the global 'websim' object which is available in the execution scope. For example: await websim.imageGen({ prompt: 'a cat' });`
                    },
                    {
                        role: "user",
                        content: `Create JavaScript for: ${prompt}

HTML Structure: ${JSON.stringify(htmlJson, null, 2)}
CSS Structure: ${JSON.stringify(cssJson, null, 2)}
Project Analysis: ${JSON.stringify(promptAnalysis, null, 2)}`
                    }
                ],
                json: true
            });
            
            return JSON.parse(completion.content);
        } catch (error) {
            console.error('Error generating JavaScript:', error);
            return this.generateFallbackJS(prompt, htmlJson, cssJson, promptAnalysis);
        }
    }
    
    generateFallbackJS(prompt, htmlJson, cssJson, promptAnalysis = null) {
        const functions = [];
        const features = promptAnalysis?.features || [];
        const projectType = promptAnalysis?.projectType || this.detectProjectType(prompt);
        let init = '';

        if (projectType.includes('todo')) {
            functions.push(
                {
                    name: 'addTask',
                    params: [],
                    body: `const input = document.getElementById('taskInput');
    const list = document.getElementById('taskList');
    if (input.value.trim()) {
        const li = document.createElement('li');
        const taskId = 'task-' + Date.now();
        li.id = taskId;
        li.innerHTML = \`
            <div class="task-item">
                <span class="task-text">\${input.value}</span>
                <button class="delete-btn">×</button>
            </div>
        \`;
        
        // Add styles and events via JS for better encapsulation
        Object.assign(li.style, {
            padding: '15px',
            margin: '10px 0',
            background: 'rgba(102, 126, 234, 0.1)',
            borderRadius: '10px',
            borderLeft: '4px solid #667eea',
            transition: 'all 0.3s ease',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
        });

        li.addEventListener('mouseenter', () => {
            li.style.transform = 'translateX(10px)';
            li.style.background = 'rgba(102, 126, 234, 0.2)';
        });
        li.addEventListener('mouseleave', () => {
            li.style.transform = 'translateX(0)';
            li.style.background = 'rgba(102, 126, 234, 0.1)';
        });

        li.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation(); // prevent li click events
            li.remove();
        });

        list.appendChild(li);
        input.value = '';
        input.focus();
    }`
                }
            );
            
            init = `document.getElementById('addBtn').addEventListener('click', addTask);
document.getElementById('taskInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});
document.getElementById('taskInput').focus();`;
        } else if (projectType.includes('calculator')) {
            functions.push(
                {
                    name: 'calculate',
                    params: ['value'],
                    body: `const display = document.getElementById('display');
    if (value === 'C') {
        display.value = '0';
    } else if (value === '=') {
        try {
            const result = eval(display.value.replace('×', '*').replace('÷', '/').replace('−', '-'));
            display.value = result;
        } catch {
            display.value = 'Error';
            setTimeout(() => display.value = '0', 1500);
        }
    } else {
        if (display.value === '0' || display.value === 'Error') {
            display.value = value;
        } else {
            display.value += value;
        }
    }`
                }
            );
            
            init = `document.querySelectorAll('.calc-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        calculate(btn.dataset.value);
        btn.style.transform = 'scale(0.9)';
        setTimeout(() => btn.style.transform = 'scale(1)', 100);
    });
});`;
        }

        return { functions, init, features, projectType };
    }

    async improveStructure(layer, currentStructure, improvement, promptAnalysis = null, stateAnalysis = null, availableAssets = {}) {
        await this.delay(200);
        
        try {
            // Use AI to make more targeted improvements
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `Improve the ${layer} structure based on the analysis.
Return the improved JSON structure. Make specific improvements based on the state analysis.
If you need to add or fix an image, you MUST use a URL from the 'availableAssets' list provided in the user prompt. Do not invent new image paths or use placeholders. If the correct asset is available, use it to replace broken images or add new ones.

Current available assets: ${JSON.stringify(availableAssets)}`
                    },
                    {
                        role: "user",
                        content: `Current ${layer} structure: ${JSON.stringify(currentStructure, null, 2)}
                        
Project goals: ${JSON.stringify(promptAnalysis, null, 2)}
State analysis: ${JSON.stringify(stateAnalysis, null, 2)}
Focus for this iteration: ${improvement}
Available assets: ${JSON.stringify(availableAssets, null, 2)}`
                    }
                ],
                json: true
            });
            
            return JSON.parse(completion.content);
        } catch (error) {
            console.error(`Error improving ${layer}:`, error);
            // Fallback to original logic if JSON parsing fails
            const improved = JSON.parse(JSON.stringify(currentStructure));
            
            if (layer === 'css' && improved.styles) {
                const improvements = {
                    'transition': 'all 0.3s ease',
                    'transform': 'scale(1.02)',
                    'box-shadow': '0 8px 25px rgba(0,0,0,0.1)',
                    'border-radius': '12px',
                    'backdrop-filter': 'blur(10px)'
                };
                
                const randomStyle = improved.styles[Math.floor(Math.random() * improved.styles.length)];
                const randomProp = Object.keys(improvements)[Math.floor(Math.random() * Object.keys(improvements).length)];
                randomStyle.properties[randomProp] = improvements[randomProp];
            }
            
            return improved;
        }
    }
    
    async generateImageAsset(description, transparent = true) {
        try {
            this.addAILog(`Generating image asset for prompt: "${description}"`);
            const result = await websim.imageGen({
                prompt: `${description}, icon, simple, vector art`,
                transparent: transparent,
                aspect_ratio: "1:1"
            });
            
            if (result && result.url) {
                 this.addAILog(`Image successfully generated: ${result.url}`);
                 return result.url;
            }
            throw new Error("Image generation returned no URL.");
        } catch (error) {
            console.error('Error generating image asset:', error);
            this.addAILog(`Error generating image: ${error.message}`);
            return null;
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Handle sandbox messages
window.addEventListener('message', function(event) {
    if (event.data.type === 'sandbox-log') {
        const logOutput = document.getElementById('logOutput');
        const logEntry = document.createElement('div');
        logEntry.style.color = event.data.logType === 'error' ? '#ff6b6b' : 
                              event.data.logType === 'warn' ? '#ffd93d' : '#00ff00';
        logEntry.textContent = `[${event.data.logType.toUpperCase()}] ${event.data.message}`;
        logOutput.appendChild(logEntry);
        logOutput.scrollTop = logOutput.scrollHeight;
    }
});

// Initialize when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new AIApplicationBuilder();
    window.app = app; // Make it globally accessible for event handlers in HTML
});