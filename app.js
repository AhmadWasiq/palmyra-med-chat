document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const submitBtn = document.getElementById('submitBtn');
    const testConfigBtn = document.getElementById('testConfigBtn');
    const closeConfigBtn = document.getElementById('closeConfigBtn');
    const configPanel = document.getElementById('configPanel');
    const promptInput = document.getElementById('prompt');
    const chatContainer = document.getElementById('chatContainer');
    const messageForm = document.getElementById('messageForm');
    const statusDiv = document.getElementById('status');
    const configStatusDiv = document.getElementById('configStatus');
    const proxyToggle = document.getElementById('proxyToggle');
    
    // Enable debug mode for detailed logging
    const DEBUG = false;
    
    // Chat history to send to API
    let chatHistory = [{
        role: "system",
        content: "You are Palmyra Med, a 70B-parameter medical AI assistant. You provide accurate, scientifically grounded medical information. However, you should always remind users you are not a replacement for professional medical advice, diagnosis, or treatment. When uncertain, admit limitations and suggest consulting healthcare professionals. Use a helpful, informative, and empathetic tone."
    }];
    
    // Auto-resize textarea as user types
    function autoResizeTextarea() {
        promptInput.style.height = "auto";
        promptInput.style.height = (promptInput.scrollHeight) + "px";
    }
    
    promptInput.addEventListener('input', autoResizeTextarea);
    
    // Focus input field on page load
    promptInput.focus();
    
    console.log("Checking config:", window.config);

    // Check if config is available and contains API key
    if (typeof window.config === 'undefined' || !window.config || !window.config.apiKey) {
        console.error("Config object not found or incomplete:", window.config);
        showStatus("Error: API configuration not found", true);
        testConfigBtn.classList.add("text-red-600");
        return;
    }

    console.log("API configuration loaded successfully");
    
    // Setup proxy toggle based on current config
    proxyToggle.checked = window.config.useProxy;
    
    // Proxy toggle event listener
    proxyToggle.addEventListener('change', () => {
        window.config.useProxy = proxyToggle.checked;
        updateConfigDisplay();
        localStorage.setItem('useProxy', proxyToggle.checked);
    });
    
    // Try to load proxy setting from localStorage
    if (localStorage.getItem('useProxy') !== null) {
        const savedProxySetting = localStorage.getItem('useProxy') === 'true';
        window.config.useProxy = savedProxySetting;
        proxyToggle.checked = savedProxySetting;
    }
    
    // Update configuration display in the settings panel
    function updateConfigDisplay() {
        const apiKey = window.config.apiKey;
        const maskedKey = apiKey.length > 10 
            ? `${apiKey.substring(0, 6)}...${apiKey.substring(apiKey.length - 4)}`
            : "***hidden***";
        
        document.querySelector('.api-key-display').textContent = maskedKey;
        document.querySelector('.proxy-status').textContent = window.config.useProxy ? 'Yes' : 'No';
        document.querySelector('.model-name').textContent = window.config.model;
    }
    
    // Initialize config display
    updateConfigDisplay();
    
    // Show status message
    function showStatus(message, isError = false) {
        statusDiv.textContent = message;
        
        if (isError) {
            statusDiv.classList.add("text-red-600");
        } else {
            statusDiv.classList.remove("text-red-600");
        }
        
        // Clear status after 5 seconds if it's not an error
        if (!isError) {
            setTimeout(() => {
                statusDiv.textContent = "";
            }, 5000);
        }
    }

    // Toggle configuration panel
    testConfigBtn.addEventListener('click', () => {
        configPanel.classList.toggle('show');
        configPanel.classList.toggle('hidden');
    });
    
    // Close configuration panel
    closeConfigBtn.addEventListener('click', () => {
        configPanel.classList.remove('show');
        configPanel.classList.add('hidden');
    });

    // Add a message to the chat container
    function addMessageToChat(content, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
        
        let avatarContent = isUser ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
        
        messageDiv.innerHTML = `
            <div class="avatar ${isUser ? 'user-avatar' : 'ai-avatar'}">${avatarContent}</div>
            <div class="message-content">
                ${content}
                ${!isUser ? `<button class="copy-btn text-xs text-gray-400 hover:text-gray-600 mt-2 float-right">
                    <i class="fas fa-copy mr-1"></i> Copy
                </button>` : ''}
            </div>
        `;
        
        chatContainer.appendChild(messageDiv);
        
        // Add click event for copy button
        if (!isUser) {
            const copyBtn = messageDiv.querySelector('.copy-btn');
            copyBtn.addEventListener('click', () => {
                const textToCopy = messageDiv.querySelector('.message-content').innerText
                    .replace('Copy', '').trim(); // Remove the "Copy" text from the copied content
                
                navigator.clipboard.writeText(textToCopy)
                    .then(() => {
                        copyBtn.innerHTML = '<i class="fas fa-check mr-1"></i> Copied!';
                        setTimeout(() => {
                            copyBtn.innerHTML = '<i class="fas fa-copy mr-1"></i> Copy';
                        }, 2000);
                    })
                    .catch(err => {
                        console.error('Failed to copy text: ', err);
                    });
            });
        }
        
        // Scroll to bottom
        chatContainer.scrollTop = chatContainer.scrollHeight;
        
        return messageDiv;
    }
    
    // Add typing indicator
    function addTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message ai-message typing-message';
        typingDiv.innerHTML = `
            <div class="avatar ai-avatar"><i class="fas fa-robot"></i></div>
            <div class="message-content">
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;
        chatContainer.appendChild(typingDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        return typingDiv;
    }
    
    // Process Markdown-like formatting in AI messages
    function formatAiMessage(text) {
        // Handle code blocks
        text = text.replace(/```([\s\S]*?)```/g, '<pre>$1</pre>');
        
        // Handle inline code
        text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
        
        // Handle bold text
        text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Handle italic text
        text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        // Handle line breaks
        text = text.replace(/\n/g, '<br>');
        
        return text;
    }

    // Handle message submission
    async function handleSubmit(e) {
        if (e) e.preventDefault();
        
        const prompt = promptInput.value.trim();
        if (!prompt) {
            showStatus("Please enter a message", true);
            return;
        }

        // Disable input and button while processing
        promptInput.disabled = true;
        submitBtn.disabled = true;
        
        // Add user message to the chat
        addMessageToChat(prompt, true);
        
        // Add user message to history
        chatHistory.push({
            role: "user",
            content: prompt
        });
        
        // Clear input field and reset height
        promptInput.value = "";
        promptInput.style.height = "auto";
        
        // Add typing indicator
        const typingIndicator = addTypingIndicator();
        
        // Show status
        showStatus("Generating response...");

        try {
            const apiUrl = window.config.useProxy ? 
                `${window.config.proxyUrl}/chat/completions` : 
                `${window.config.baseUrl}/chat/completions`;
                
            if (DEBUG) {
                console.log("Making API request to:", apiUrl);
                console.log("Using proxy:", window.config.useProxy);
                console.log("Request payload:", {
                    model: window.config.model,
                    messages: [
                        { role: "system", content: "You are Vita, an empathetic AI health assistant. Engage users in discussions about their health problems and symptoms with genuine curiosity and compassion. Ensure your responses are brief and focused, addressing one question at a time to avoid overwhelming the user" },
                        { role: "user", content: prompt }
                    ],
                    temperature: 0.2,
                    top_p: 0.7,
                    max_tokens: 1024,
                    stream: true
                });
                console.log("Using API key:", window.config.apiKey.substring(0, 6) + "..." + window.config.apiKey.substring(window.config.apiKey.length - 4));
            }

            const response = await fetch(apiUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${window.config.apiKey}`
                },
                body: JSON.stringify({
                    model: window.config.model,
                    messages: [
                        { role: "system", content: "You are Vita, an empathetic AI health assistant. Engage users in discussions about their health problems and symptoms with genuine curiosity and compassion. Ensure your responses are brief and focused, addressing one question at a time to avoid overwhelming the user" },
                        { role: "user", content: prompt }
                    ],
                    temperature: 0.2,
                    top_p: 0.7,
                    max_tokens: 1024,
                    stream: true
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error("API error response:", response.status, errorText);
                throw new Error(`API returned status code ${response.status}: ${errorText || response.statusText}`);
            }

            // Remove typing indicator
            typingIndicator.remove();
            
            // Variables to collect the AI response
            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let aiResponseText = "";
            let aiMessageElement = null;

            // Process the stream
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                const chunk = decoder.decode(value);
                if (DEBUG) console.log("Received chunk:", chunk);
                
                const lines = chunk.split('\n').filter(line => line.trim() !== '');
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const jsonStr = line.slice(6);
                        if (jsonStr === '[DONE]') continue;
                        
                        try {
                            const json = JSON.parse(jsonStr);
                            const content = json.choices[0]?.delta?.content || '';
                            
                            if (content) {
                                aiResponseText += content;
                                
                                // If this is the first content received, create a new message element
                                if (!aiMessageElement) {
                                    aiMessageElement = addMessageToChat(formatAiMessage(aiResponseText), false);
                                } else {
                                    // Otherwise update the existing message content
                                    const messageContent = aiMessageElement.querySelector('.message-content');
                                    // Preserve the copy button
                                    const copyButton = messageContent.querySelector('.copy-btn');
                                    messageContent.innerHTML = formatAiMessage(aiResponseText);
                                    messageContent.appendChild(copyButton);
                                }
                                
                                // Scroll to the bottom as new content arrives
                                chatContainer.scrollTop = chatContainer.scrollHeight;
                            }
                        } catch (e) {
                            console.error("Error parsing JSON:", e, jsonStr);
                        }
                    }
                }
            }

            // Add the AI response to history
            chatHistory.push({
                role: "assistant",
                content: aiResponseText
            });
            
            showStatus("Response complete");
            
        } catch (error) {
            console.error("Error calling API:", error);
            
            // Remove typing indicator
            typingIndicator.remove();
            
            // More detailed error message for different types of failures
            let errorMessage = `Error: ${error.message}`;
            
            // Check for specific error types
            if (error.message.includes("NetworkError") || error.message.includes("Failed to fetch")) {
                errorMessage = "Network Error: Could not connect to the API. This could be due to CORS restrictions, network connectivity issues, or the API being temporarily unavailable.";
                
                if (!window.config.useProxy) {
                    errorMessage += "\n\nTry enabling the proxy server by toggling 'Use Proxy Server' in settings.";
                } else {
                    errorMessage += "\n\nThe proxy server is enabled but there might be an issue connecting to it. Make sure the proxy server is running with 'npm start'.";
                }
            } else if (error.message.includes("401")) {
                errorMessage = "Authentication Error: The API key was rejected. Please check that your API key is valid and has not expired.";
            } else if (error.message.includes("403")) {
                errorMessage = "Access Denied: Your API key does not have permission to use this model or endpoint.";
            } else if (error.message.includes("404")) {
                errorMessage = "Not Found: The requested API endpoint or model was not found. Please check the configuration.";
            } else if (error.message.includes("429")) {
                errorMessage = "Rate Limit Exceeded: Too many requests. Please try again later.";
            } else if (error.message.includes("500") || error.message.includes("502") || error.message.includes("503")) {
                errorMessage = "Server Error: The API is experiencing issues. Please try again later.";
            }
            
            // Add error message as AI response
            addMessageToChat(`<div class="text-red-600">${errorMessage}</div>`, false);
            
            showStatus("An error occurred", true);
        } finally {
            // Re-enable input and button
            promptInput.disabled = false;
            submitBtn.disabled = false;
            promptInput.focus();
        }
    }

    // Event listeners for form submission
    messageForm.addEventListener('submit', handleSubmit);
    
    // Enable Ctrl+Enter to submit
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            handleSubmit();
        }
    });
}); 