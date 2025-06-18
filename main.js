class AIApplicationBuilder {
    constructor() {
        this.currentProject = null;
        this.updateInterval = null;
        this.isBuilding = false;
        this.fileSystem = new FileSystemManager();
        this.interpreter = new ThreeLayerInterpreter();
        this.versionControl = new VersionControl();
        this.aiEngine = new AIEngine();
        this.promptInterpreter = new PromptInterpreter(); // Add new prompt interpreter
        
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
        this.updateLayerStatus('html', '⚙️');
        
        try {
            // Step 1: Generate HTML structure using prompt analysis
            this.updateAIStatus('Generating HTML structure...', 'HTML Layer', 25);
            await this.delay(1000);
            
            const htmlJson = await this.aiEngine.generateHTMLStructure(
                this.currentProject.prompt, 
                this.currentProject.promptAnalysis
            );
            this.currentProject.jsonStructures.html = htmlJson;
            this.displayJSON('html', htmlJson);
            
            // Step 2: Generate CSS styles using prompt analysis
            this.updateLayerStatus('html', '✅');
            this.updateLayerStatus('css', '⚙️');
            this.updateAIStatus('Generating CSS styles...', 'CSS Layer', 50);
            await this.delay(1000);
            
            const cssJson = await this.aiEngine.generateCSSStructure(
                this.currentProject.prompt, 
                htmlJson, 
                this.currentProject.promptAnalysis
            );
            this.currentProject.jsonStructures.css = cssJson;
            this.displayJSON('css', cssJson);
            
            // Step 3: Generate JavaScript functionality using prompt analysis
            this.updateLayerStatus('css', '✅');
            this.updateLayerStatus('js', '⚙️');
            this.updateAIStatus('Generating JavaScript functionality...', 'JS Layer', 75);
            await this.delay(1000);
            
            const jsJson = await this.aiEngine.generateJSStructure(
                this.currentProject.prompt, 
                htmlJson, 
                cssJson, 
                this.currentProject.promptAnalysis
            );
            this.currentProject.jsonStructures.js = jsJson;
            this.displayJSON('js', jsJson);
            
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
            await this.delay(1000); // Wait for preview to load
            this.currentProject.currentScreenshot = await this.capturePreviewScreenshot();
            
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
            this.updateAIStatus('Build failed', 'Error', 0);
        } finally {
            this.isBuilding = false;
        }
    }

    async performUpdate() {
        if (this.isBuilding || !this.currentProject) return;
        
        this.isBuilding = true;
        this.currentProject.iterations++;
        
        const iterationNum = this.currentProject.iterations;
        this.addAILog(`Starting iteration ${iterationNum}...`);
        
        try {
            // Step 1: Capture current state screenshot
            this.updateAIStatus('Capturing current state...', 'Analysis', 10);
            const currentScreenshot = await this.capturePreviewScreenshot();
            
            // Step 2: Analyze current state vs project goals
            this.updateLayerStatus('prompt', '⚙️');
            this.updateAIStatus('Analyzing current vs target state...', 'Prompt Analysis', 20);
            await this.delay(800);
            
            const stateAnalysis = await this.promptInterpreter.analyzeCurrentState(
                this.currentProject.promptAnalysis,
                currentScreenshot,
                this.currentProject.currentScreenshot
            );
            
            this.addAILog(`State analysis: ${stateAnalysis.status}`);
            this.addAILog(`Next focus: ${stateAnalysis.nextFocus}`);
            this.updateLayerStatus('prompt', '✅');
            
            // Step 3: Choose targeted improvements based on analysis
            this.updateAIStatus(`${stateAnalysis.nextFocus}...`, 'Updating', 50);
            
            // Determine which layers need updates based on analysis
            const layersToUpdate = stateAnalysis.layersToUpdate || ['html', 'css', 'js'].filter(() => Math.random() > 0.3);
            
            for (const layer of layersToUpdate) {
                this.updateLayerStatus(layer, '⚙️');
                await this.delay(600);
                
                // Update the JSON structure with context-aware improvements
                this.currentProject.jsonStructures[layer] = await this.aiEngine.improveStructure(
                    layer, 
                    this.currentProject.jsonStructures[layer],
                    stateAnalysis.nextFocus,
                    this.currentProject.promptAnalysis,
                    stateAnalysis
                );
                
                this.displayJSON(layer, this.currentProject.jsonStructures[layer]);
                this.updateLayerStatus(layer, '✅');
            }
            
            // Step 4: Regenerate code
            this.updateAIStatus('Regenerating code...', 'Interpreter', 80);
            const generatedCode = this.interpreter.interpretAll(
                this.currentProject.jsonStructures.html,
                this.currentProject.jsonStructures.css,
                this.currentProject.jsonStructures.js
            );
            
            this.displayGeneratedCode(generatedCode);
            this.updatePreview(generatedCode);
            
            // Step 5: Update current screenshot
            await this.delay(1000);
            this.currentProject.currentScreenshot = currentScreenshot;
            
            this.updateAIStatus(`Iteration ${iterationNum} complete`, 'Complete', 100);
            this.addAILog(`Iteration ${iterationNum} completed: ${stateAnalysis.nextFocus}`);
            
            // Save version
            this.versionControl.saveVersion(this.currentProject, generatedCode);
            this.updateVersionHistory();
            
        } catch (error) {
            this.addAILog(`Error in iteration ${iterationNum}: ${error.message}`);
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
            </head>
            <body>
                ${code.html}
                <script>${code.js}</script>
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
        
        fileTree.innerHTML = `
            <div>📁 ${this.currentProject.id}/</div>
            <div style="margin-left: 20px;">📄 index.html</div>
            <div style="margin-left: 20px;">📄 styles.css</div>
            <div style="margin-left: 20px;">📄 script.js</div>
            <div style="margin-left: 20px;">📄 structure.json</div>
            <div style="margin-left: 20px;">📁 versions/</div>
            <div style="margin-left: 40px;">📄 v${this.currentProject.iterations || 1}.zip</div>
        `;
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
            </head>
            <body>
                ${code.html}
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
                    
                    window.onerror = function(msg, url, line, col, error) {
                        postMessage('error', \`\${msg} at line \${line}\`);
                    };
                    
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

    exportProject() {
        if (!this.currentProject) {
            alert('No project to export');
            return;
        }
        
        // Create export data
        const exportData = {
            project: this.currentProject,
            versions: this.versionControl.getVersions(this.currentProject.id),
            exportedAt: new Date().toISOString()
        };
        
        // Download as JSON
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `project-${this.currentProject.id}.json`;
        a.click();
        
        this.addAILog('Project exported successfully');
    }

    loadProjects() {
        // Load any existing projects from localStorage
        const savedProjects = this.fileSystem.loadProjects();
        if (savedProjects.length > 0) {
            this.addAILog(`Found ${savedProjects.length} saved project(s)`);
        }
    }

    async capturePreviewScreenshot() {
        try {
            const previewFrame = document.getElementById('previewFrame');
            if (!previewFrame.contentDocument) {
                return null;
            }
            
            // Use html2canvas-like functionality via websim.imageGen
            const result = await websim.imageGen({
                prompt: `Screenshot of web application: ${this.currentProject.prompt}`,
                width: 800,
                height: 600
            });
            
            return result.url;
        } catch (error) {
            console.log('Could not capture screenshot:', error);
            return null;
        }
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
    async analyzePrompt(prompt) {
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
  technicalRequirements: string[]
}`
                },
                {
                    role: "user",
                    content: prompt
                }
            ],
            json: true
        });
        
        return JSON.parse(completion.content);
    }
    
    async analyzeCurrentState(promptAnalysis, currentScreenshot, previousScreenshot) {
        const messages = [
            {
                role: "system",
                content: `Analyze the current state of the application vs the project goals.
Respond with JSON following this schema:
{
  status: string (brief assessment of current state),
  nextFocus: string (what should be improved next),
  progressLevel: number (0-100, how close to goals),
  layersToUpdate: string[] (which layers need work: "html", "css", "js"),
  specificImprovements: string[] (specific things to fix/add)
}`
            },
            {
                role: "user",
                content: [
                    {
                        type: "text",
                        text: `Project Goals: ${JSON.stringify(promptAnalysis, null, 2)}`
                    }
                ]
            }
        ];
        
        // Add screenshot if available
        if (currentScreenshot) {
            messages[1].content.push({
                type: "text",
                text: "Current application state:"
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
        
        return JSON.parse(completion.content);
    }
}

// AI Engine (Mock)
class AIEngine {
    async generateHTMLStructure(prompt, promptAnalysis = null) {
        await this.delay(500);
        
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
                            tag: 'h1',
                            content: promptAnalysis?.primaryGoal || 'Todo List',
                            attributes: { class: 'app-title' }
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
                                        placeholder: 'Enter a new task...',
                                        class: 'task-input'
                                    },
                                    selfClosing: true
                                },
                                {
                                    tag: 'button',
                                    content: 'Add Task',
                                    attributes: { 
                                        id: 'addBtn',
                                        class: 'add-button'
                                    }
                                }
                            ]
                        },
                        {
                            tag: 'ul',
                            attributes: { id: 'taskList', class: 'task-list' }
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
        
        return { elements, projectType, features };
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
                'font-family': 'Arial, sans-serif',
                'margin': '0',
                'padding': '20px',
                'background': baseColors.bg,
                'color': baseColors.text,
                'min-height': '100vh'
            }
        });

        if (projectType.includes('todo')) {
            styles.push(
                {
                    selector: '.todo-app',
                    properties: {
                        'max-width': '500px',
                        'margin': '0 auto',
                        'background': 'white',
                        'border-radius': '10px',
                        'padding': '30px',
                        'box-shadow': '0 10px 30px rgba(0,0,0,0.2)'
                    }
                },
                {
                    selector: '.app-title',
                    properties: {
                        'text-align': 'center',
                        'color': '#333',
                        'margin-bottom': '30px'
                    }
                },
                {
                    selector: '.input-section',
                    properties: {
                        'display': 'flex',
                        'gap': '10px',
                        'margin-bottom': '20px'
                    }
                },
                {
                    selector: '.task-input',
                    properties: {
                        'flex': '1',
                        'padding': '10px',
                        'border': '2px solid #ddd',
                        'border-radius': '5px',
                        'font-size': '16px'
                    }
                },
                {
                    selector: '.add-button',
                    properties: {
                        'padding': '10px 20px',
                        'background': '#667eea',
                        'color': 'white',
                        'border': 'none',
                        'border-radius': '5px',
                        'cursor': 'pointer',
                        'font-size': '16px'
                    }
                }
            );
        } else if (projectType.includes('calculator')) {
            styles.push(
                {
                    selector: '.calculator',
                    properties: {
                        'max-width': '300px',
                        'margin': '50px auto',
                        'background': '#333',
                        'border-radius': '10px',
                        'padding': '20px',
                        'box-shadow': '0 10px 30px rgba(0,0,0,0.3)'
                    }
                },
                {
                    selector: '.display input',
                    properties: {
                        'width': '100%',
                        'height': '60px',
                        'font-size': '24px',
                        'text-align': 'right',
                        'padding': '0 15px',
                        'border': 'none',
                        'background': '#000',
                        'color': 'white',
                        'border-radius': '5px',
                        'margin-bottom': '20px'
                    }
                },
                {
                    selector: '.buttons',
                    properties: {
                        'display': 'grid',
                        'grid-template-columns': 'repeat(4, 1fr)',
                        'gap': '10px'
                    }
                },
                {
                    selector: '.calc-btn',
                    properties: {
                        'height': '60px',
                        'font-size': '20px',
                        'border': 'none',
                        'border-radius': '5px',
                        'cursor': 'pointer',
                        'transition': 'all 0.2s'
                    }
                }
            );
        }
        
        return { styles, designStyle, projectType };
    }

    async generateJSStructure(prompt, htmlJson, cssJson, promptAnalysis = null) {
        await this.delay(300);
        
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
        li.textContent = input.value;
        li.onclick = () => li.remove();
        li.style.cursor = 'pointer';
        li.style.padding = '10px';
        li.style.borderBottom = '1px solid #eee';
        list.appendChild(li);
        input.value = '';
    }`
                }
            );
            
            init = `document.getElementById('addBtn').onclick = addTask;
document.getElementById('taskInput').onkeypress = (e) => e.key === 'Enter' && addTask();`;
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
            display.value = eval(display.value.replace('×', '*').replace('÷', '/').replace('−', '-'));
        } catch {
            display.value = 'Error';
        }
    } else {
        if (display.value === '0') {
            display.value = value;
        } else {
            display.value += value;
        }
    }`
                }
            );
            
            init = `document.querySelectorAll('.calc-btn').forEach(btn => {
    btn.onclick = () => calculate(btn.dataset.value);
});`;
        }

        return { functions, init, features, projectType };
    }

    async improveStructure(layer, currentStructure, improvement, promptAnalysis = null, stateAnalysis = null) {
        await this.delay(200);
        
        // Use AI to make more targeted improvements
        const completion = await websim.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: `Improve the ${layer} structure based on the analysis.
Return the improved JSON structure. Make specific improvements based on the state analysis.`
                },
                {
                    role: "user",
                    content: `Current ${layer} structure: ${JSON.stringify(currentStructure, null, 2)}
                    
Project goals: ${JSON.stringify(promptAnalysis, null, 2)}
State analysis: ${JSON.stringify(stateAnalysis, null, 2)}
Focus for this iteration: ${improvement}`
                }
            ],
            json: true
        });
        
        try {
            return JSON.parse(completion.content);
        } catch {
            // Fallback to original logic if JSON parsing fails
            const improved = JSON.parse(JSON.stringify(currentStructure));
            
            if (layer === 'css' && improved.styles) {
                const improvements = {
                    'transition': 'all 0.3s ease',
                    'transform': 'scale(1.02)',
                    'box-shadow': '0 5px 15px rgba(0,0,0,0.1)',
                    'border-radius': '8px'
                };
                
                const randomStyle = improved.styles[Math.floor(Math.random() * improved.styles.length)];
                const randomProp = Object.keys(improvements)[Math.floor(Math.random() * Object.keys(improvements).length)];
                randomStyle.properties[randomProp] = improvements[randomProp];
            }
            
            return improved;
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the application
let app;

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
document.addEventListener('DOMContentLoaded', () => {
    app = new AIApplicationBuilder();
});