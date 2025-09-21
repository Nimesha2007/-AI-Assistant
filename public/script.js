// Global variables
let authToken = localStorage.getItem('authToken');
let currentUser = null;
let selectedImage = null;
let selectedProfilePicture = null;

// Chat session management
let currentChatId = null;
let chatSessions = JSON.parse(localStorage.getItem('chatSessions')) || [];
let recentTabOpen = false;
let chatToDelete = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Show app loading animation
    showAppLoading();
    
    // Simulate app initialization delay for better UX
    setTimeout(() => {
        hideAppLoading();
        
        if (authToken) {
            verifyToken();
        } else {
            showAuthModal();
        }
    }, 1000);
    
    // Initialize chat sessions with server history integration
    loadChatHistoryWithSessions();
    
    // Set up automatic saving every 10 seconds for better persistence
    setInterval(autoSaveCurrentChat, 10000);
    
    // Save chat when user leaves the page
    window.addEventListener('beforeunload', saveCurrentChat);
    
    // Save chat when page becomes hidden (tab switch, minimize, etc.)
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            saveCurrentChat();
        }
    });
    
    // Save chat when user switches tabs (for browsers that support it)
    window.addEventListener('blur', saveCurrentChat);
    
    // Save chat when user closes the tab/window
    window.addEventListener('unload', saveCurrentChat);
    
    // Make tab header clickable
    const tabHeader = document.querySelector('.tab-header');
    if (tabHeader) {
        tabHeader.addEventListener('click', toggleRecentTab);
    }
    
    // Delete confirmation checkbox listener removed - using direct deletion now
});

// Auth Modal Functions
function switchTab(tab) {
    // Remove active class from all tabs and forms
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
    
    // Add active class to selected tab and form
    event.target.classList.add('active');
    document.getElementById(tab + 'Form').classList.add('active');
}

function showAuthModal() {
    document.getElementById('authModal').style.display = 'flex';
    document.getElementById('app').style.display = 'none';
}

function hideAuthModal() {
    document.getElementById('authModal').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
}

// Authentication Functions
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        showLoading('Logging in...');
        
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            updateUserProfileDisplay();
            hideLoading();
            hideAuthModal();
            console.log('Login successful!');
            loadChatHistoryWithSessions();
        } else {
            hideLoading();
            console.error('Login failed:', data.error || 'Login failed');
        }
    } catch (error) {
        hideLoading();
        console.error('Network error. Please try again.');
        console.error('Login error:', error);
    }
}

async function handleRegister(event) {
    event.preventDefault();
    
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    
    try {
        showLoading('Creating account...');
        
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            updateUserProfileDisplay();
            hideLoading();
            hideAuthModal();
            console.log('Account created successfully!');
            loadChatHistoryWithSessions();
        } else {
            hideLoading();
            console.error('Registration failed:', data.error || 'Registration failed');
        }
    } catch (error) {
        hideLoading();
        console.error('Network error. Please try again.');
        console.error('Registration error:', error);
    }
}

async function verifyToken() {
    try {
        const response = await fetch('/api/verify', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUserProfileDisplay();
            hideAuthModal();
            loadChatHistory();
        } else {
            logout();
        }
    } catch (error) {
        console.error('Token verification error:', error);
        logout();
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    currentChatId = null;
    chatSessions = [];
    recentTabOpen = false;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('chatSessions');
    showAuthModal();
    clearChatMessages();
}

// Image Functions
function handleImageSelect(event) {
    const file = event.target.files[0];
    if (file) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
            console.error('Please select a valid image file (PNG, JPG, etc.)');
            return;
        }
        
        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            console.error('Image size must be less than 10MB');
            return;
        }
        
        // Show loading state for image processing
        showImageLoading();
        
        selectedImage = file;
        showImagePreview(file);
    }
}

function showImagePreview(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        // Hide loading state
        hideImageLoading();
        
        const preview = document.getElementById('imagePreview');
        const previewImage = document.getElementById('previewImage');
        previewImage.src = e.target.result;
        preview.style.display = 'block';
        
        // Add success animation
        preview.style.animation = 'imagePreviewSuccess 0.5s ease-out';
    };
    reader.readAsDataURL(file);
}

function removeImage() {
    selectedImage = null;
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('imageInput').value = '';
}

// Chat Functions
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!message && !selectedImage) return;
    
    // Store the image before clearing it
    const imageToSend = selectedImage;
    
    // Add user message to chat (with image)
    addMessageToChat(message, 'user', imageToSend);
    
    // Save chat immediately after user sends message
    saveCurrentChat();
    
    // Clear input and image preview immediately after adding to chat
    messageInput.value = '';
    removeImage(); // Clear selected image from sending bar
    
    // Disable send button
    const sendBtn = document.getElementById('sendBtn');
    sendBtn.disabled = true;
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        const formData = new FormData();
        formData.append('message', message || 'Please analyze this image');
        if (imageToSend) {
            formData.append('image', imageToSend);
        }
        
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'X-Session-ID': currentChatId || `session_${Date.now()}_${currentUser?.userId || 'anonymous'}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Hide typing indicator before adding AI response
            hideTypingIndicator();
            addMessageToChat(data.response, 'ai');
            // Save chat after successful message exchange
            saveCurrentChat();
            updateRecentChatsList();
        } else {
            hideTypingIndicator();
            addMessageToChat('Sorry, I encountered an error. Please try again.', 'ai');
            console.error('Failed to get AI response:', data.error || 'Failed to get AI response');
        }
    } catch (error) {
        hideTypingIndicator();
        addMessageToChat('Sorry, I encountered a network error. Please try again.', 'ai');
        console.error('Network error. Please try again.');
        console.error('Chat error:', error);
    } finally {
        sendBtn.disabled = false;
    }
}

function addMessageToChat(message, sender, image = null, isFromHistory = false, imageData = null) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    
    if (sender === 'user') {
        // Show user profile picture or initials
        if (currentUser && currentUser.profile_picture_url) {
            const profileImg = document.createElement('img');
            profileImg.src = currentUser.profile_picture_url;
            profileImg.alt = 'Profile';
            profileImg.className = 'message-avatar-img';
            avatar.appendChild(profileImg);
        } else {
            const initials = document.createElement('div');
            initials.className = 'message-avatar-initials';
            initials.textContent = getInitials(currentUser ? (currentUser.display_name || currentUser.email) : 'User');
            avatar.appendChild(initials);
        }
    } else {
        // Create AI chatbot avatar with profile image
        avatar.innerHTML = `
            <div class="ai-avatar">
                <div class="ai-avatar-bg">
                    <i class="fas fa-robot"></i>
                </div>
                <div class="ai-status-indicator"></div>
            </div>
        `;
    }
    
    const content = document.createElement('div');
    content.className = 'message-content';
    
    // Add image if present (either from current upload or from history)
    if (sender === 'user') {
        if (image && !isFromHistory) {
            // Current image upload
            const imageElement = document.createElement('img');
            imageElement.className = 'message-image';
            imageElement.src = URL.createObjectURL(image);
            content.appendChild(imageElement);
        } else if (imageData && isFromHistory) {
            // Image from chat history
            const imageElement = document.createElement('img');
            imageElement.className = 'message-image';
            imageElement.src = imageData;
            content.appendChild(imageElement);
        }
    }
    
    // Add message text if present
    if (message) {
        // Process message for code blocks and inline code
        const processedContent = processMessageContent(message);
        content.appendChild(processedContent);
    }
    
    // Only show timestamp for new messages, not for history messages
    if (!isFromHistory) {
    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = new Date().toLocaleTimeString();
    content.appendChild(time);
    }
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function loadChatHistory() {
    try {
        const response = await fetch('/api/chat/history', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            clearChatMessages();
            
            // Add welcome message
            addMessageToChat("Hello! I'm your AI assistant powered by Google Gemini. How can I help you today?", 'ai');
            
            // Debug: Log chat history data
            console.log('Chat history loaded:', data.history);
            
            // Add chat history (reverse order to show oldest first)
            data.history.reverse().forEach(chat => {
                console.log('Processing chat message:', {
                    has_image: chat.has_image,
                    has_image_data: !!chat.image_data,
                    message: chat.user_message
                });
                
                // For user messages, show image preview if available
                if (chat.has_image && chat.image_data) {
                    console.log('Adding message with image preview');
                    addMessageToChat(chat.user_message, 'user', null, true, chat.image_data);
                } else if (chat.has_image && !chat.image_data) {
                    console.log('Message has image flag but no image data - showing placeholder');
                    addMessageToChat(chat.user_message + ' [📷 Image was sent - data not available]', 'user', null, true);
                } else {
                    addMessageToChat(chat.user_message, 'user', null, true);
                }
                addMessageToChat(chat.ai_response, 'ai', null, true);
            });
        }
    } catch (error) {
        console.error('Error loading chat history:', error);
    }
}

function clearChatMessages() {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';
}

// Event Listeners
document.getElementById('messageInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// UI Helper Functions
function showLoading(message = 'Loading...') {
    const spinner = document.getElementById('loadingSpinner');
    spinner.querySelector('p').textContent = message;
    spinner.style.display = 'block';
}

function hideLoading() {
    document.getElementById('loadingSpinner').style.display = 'none';
}

// Typing Indicator Functions
function showTypingIndicator() {
    const chatMessages = document.getElementById('chatMessages');
    
    // Remove any existing typing indicator
    hideTypingIndicator();
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message ai-message typing-message';
    typingDiv.id = 'typingIndicator';
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.innerHTML = `
        <div class="ai-avatar">
            <div class="ai-avatar-bg">
                <i class="fas fa-robot"></i>
            </div>
            <div class="ai-status-indicator"></div>
        </div>
    `;
    
    const content = document.createElement('div');
    content.className = 'message-content';
    content.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <span class="typing-text">AI is typing...</span>
        </div>
    `;
    
    typingDiv.appendChild(avatar);
    typingDiv.appendChild(content);
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

// Skeleton Loading Functions
function showSkeletonLoading(count = 2) {
    const chatMessages = document.getElementById('chatMessages');
    
    // Remove any existing skeleton loading
    hideSkeletonLoading();
    
    for (let i = 0; i < count; i++) {
        const skeletonDiv = document.createElement('div');
        skeletonDiv.className = 'skeleton-message';
        skeletonDiv.id = `skeletonMessage${i}`;
        
        // Randomly choose between user and AI skeleton
        const isUser = Math.random() > 0.5;
        
        skeletonDiv.innerHTML = `
            <div class="skeleton-avatar"></div>
            <div class="skeleton-content">
                <div class="skeleton-line short"></div>
                <div class="skeleton-line medium"></div>
                ${Math.random() > 0.7 ? '<div class="skeleton-line long"></div>' : ''}
                ${Math.random() > 0.8 ? '<div class="skeleton-code-block"></div>' : ''}
            </div>
        `;
        
        chatMessages.appendChild(skeletonDiv);
    }
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideSkeletonLoading() {
    const skeletons = document.querySelectorAll('[id^="skeletonMessage"]');
    skeletons.forEach(skeleton => skeleton.remove());
}

// Image Loading Functions
function showImageLoading() {
    const imageBtn = document.querySelector('.image-btn');
    if (imageBtn) {
        imageBtn.classList.add('image-loading');
        imageBtn.innerHTML = '<div class="inline-loading-spinner"></div>';
    }
}

function hideImageLoading() {
    const imageBtn = document.querySelector('.image-btn');
    if (imageBtn) {
        imageBtn.classList.remove('image-loading');
        imageBtn.innerHTML = '<i class="fas fa-image"></i>';
    }
}

// App Loading Functions
function showAppLoading() {
    const appLoading = document.createElement('div');
    appLoading.id = 'appLoading';
    appLoading.className = 'app-loading';
    appLoading.innerHTML = `
        <div class="app-loading-content">
            <div class="app-logo">
                <div class="app-logo-icon">
                    <i class="fas fa-robot"></i>
                </div>
                <div class="app-logo-ring"></div>
            </div>
            <h2>AI Assistant</h2>
            <p>Powered by Google Gemini</p>
            <div class="app-loading-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    document.body.appendChild(appLoading);
}

function hideAppLoading() {
    const appLoading = document.getElementById('appLoading');
    if (appLoading) {
        appLoading.style.animation = 'appLoadingFadeOut 0.5s ease-out forwards';
        setTimeout(() => {
            appLoading.remove();
        }, 500);
    }
}

// Toast notification functions removed

// Profile Management Functions
function updateUserProfileDisplay() {
    if (!currentUser) return;
    
    const userProfilePicture = document.getElementById('userProfilePicture');
    const userProfileInitials = document.getElementById('userProfileInitials');
    const userDisplayName = document.getElementById('userDisplayName');
    
    // Update display name (show display name if available, otherwise show email)
    if (currentUser.display_name) {
        userDisplayName.textContent = currentUser.display_name;
        userDisplayName.className = 'user-display-name';
    } else {
        userDisplayName.textContent = currentUser.email;
        userDisplayName.className = 'user-email';
    }
    
    // Update profile picture or initials
    if (currentUser.profile_picture_url) {
        userProfilePicture.src = currentUser.profile_picture_url;
        userProfilePicture.style.display = 'block';
        userProfileInitials.style.display = 'none';
    } else {
        userProfilePicture.style.display = 'none';
        userProfileInitials.style.display = 'flex';
        userProfileInitials.textContent = getInitials(currentUser.display_name || currentUser.email);
    }
}

function getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(word => word.charAt(0).toUpperCase()).join('').substring(0, 2);
}

function showProfileModal() {
    if (!currentUser) return;
    
    const modal = document.getElementById('profileModal');
    const modalProfilePicture = document.getElementById('modalProfilePicture');
    const modalProfileInitials = document.getElementById('modalProfileInitials');
    const profileDisplayName = document.getElementById('profileDisplayName');
    const profileEmail = document.getElementById('profileEmail');
    const removePictureBtn = document.getElementById('removePictureBtn');
    
    // Reset selected profile picture
    selectedProfilePicture = null;
    
    // Populate modal with current data
    profileEmail.value = currentUser.email;
    profileDisplayName.value = currentUser.display_name || '';
    
    // Update profile picture in modal
    if (currentUser.profile_picture_url) {
        modalProfilePicture.src = currentUser.profile_picture_url;
        modalProfilePicture.style.display = 'block';
        modalProfileInitials.style.display = 'none';
        removePictureBtn.style.display = 'inline-flex';
    } else {
        modalProfilePicture.style.display = 'none';
        modalProfileInitials.style.display = 'flex';
        modalProfileInitials.textContent = getInitials(currentUser.display_name || currentUser.email);
        removePictureBtn.style.display = 'none';
    }
    
    modal.style.display = 'flex';
}

function hideProfileModal() {
    document.getElementById('profileModal').style.display = 'none';
    selectedProfilePicture = null;
}

function handleProfilePictureSelect(event) {
    const file = event.target.files[0];
    if (file) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
            console.error('Please select a valid image file (PNG, JPG, etc.)');
            return;
        }
        
        // Validate file size (max 5MB for profile pictures)
        if (file.size > 5 * 1024 * 1024) {
            console.error('Profile picture size must be less than 5MB');
            return;
        }
        
        selectedProfilePicture = file;
        showProfilePicturePreview(file);
    }
}

function showProfilePicturePreview(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const modalProfilePicture = document.getElementById('modalProfilePicture');
        const modalProfileInitials = document.getElementById('modalProfileInitials');
        const removePictureBtn = document.getElementById('removePictureBtn');
        
        modalProfilePicture.src = e.target.result;
        modalProfilePicture.style.display = 'block';
        modalProfileInitials.style.display = 'none';
        removePictureBtn.style.display = 'inline-flex';
    };
    reader.readAsDataURL(file);
}

function removeProfilePicture() {
    selectedProfilePicture = 'REMOVE'; // Special flag to indicate removal
    const modalProfilePicture = document.getElementById('modalProfilePicture');
    const modalProfileInitials = document.getElementById('modalProfileInitials');
    const removePictureBtn = document.getElementById('removePictureBtn');
    
    modalProfilePicture.style.display = 'none';
    modalProfileInitials.style.display = 'flex';
    modalProfileInitials.textContent = getInitials(currentUser.display_name || currentUser.email);
    removePictureBtn.style.display = 'none';
    
    // Clear the file input
    document.getElementById('profilePictureInput').value = '';
}

async function updateProfile(event) {
    event.preventDefault();
    
    const displayName = document.getElementById('profileDisplayName').value.trim();
    const updateBtn = document.getElementById('updateProfileBtn');
    
    console.log('Profile update attempt:', {
        displayName,
        selectedProfilePicture: selectedProfilePicture,
        currentUser: currentUser
    });
    
    // Validate display name on frontend
    if (displayName && !/^[a-zA-Z0-9\s\-']+$/.test(displayName)) {
        console.error('Display name can only contain letters, numbers, spaces, hyphens, and apostrophes');
        return;
    }
    
    if (displayName && displayName.length > 50) {
        console.error('Display name must be 50 characters or less');
        return;
    }
    
    // Check if there are any changes to save
    const hasDisplayNameChange = displayName !== (currentUser.display_name || '');
    const hasPictureChange = selectedProfilePicture !== null;
    
    if (!hasDisplayNameChange && !hasPictureChange) {
        console.error('No changes to save');
        return;
    }
    
    // Disable button during update
    updateBtn.disabled = true;
    updateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
    
    try {
        const formData = new FormData();
        formData.append('display_name', displayName);
        
        if (selectedProfilePicture === 'REMOVE') {
            // Signal to remove the profile picture
            formData.append('remove_picture', 'true');
            console.log('Removing profile picture');
        } else if (selectedProfilePicture) {
            // Add new profile picture
            formData.append('profile_picture', selectedProfilePicture);
            console.log('Adding new profile picture');
        }
        
        console.log('Sending profile update request...');
        const response = await fetch('/api/profile', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });
        
        const data = await response.json();
        console.log('Profile update response:', { response: response.ok, data });
        
        if (response.ok) {
            // Update current user data
            currentUser.display_name = data.user.display_name;
            currentUser.profile_picture_url = data.user.profile_picture_url;
            
            // Update localStorage
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Update UI
            updateUserProfileDisplay();
            
            hideProfileModal();
            console.log('Profile updated successfully!');
            
            console.log('Profile updated successfully:', data.user);
            
            // Reset selected profile picture
            selectedProfilePicture = null;
        } else {
            console.error('Profile update failed:', data);
            console.error('Failed to update profile:', data.error || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Network error. Please try again.');
        console.error('Profile update error:', error);
    } finally {
        // Re-enable button
        updateBtn.disabled = false;
        updateBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
    }
}

// Chat Session Management Functions
function initializeChatSessions() {
    // Load chat sessions from localStorage
    try {
        const savedSessions = localStorage.getItem('chatSessions');
        if (savedSessions) {
            chatSessions = JSON.parse(savedSessions);
            console.log('Loaded chat sessions:', chatSessions.length);
        } else {
            // Try to restore from backup if main storage is empty
            if (restoreChatSessionsFromBackup()) {
                console.log('Restored chat sessions from backup');
            }
        }
    } catch (error) {
        console.error('Failed to load chat sessions:', error);
        // Try to restore from backup
        if (restoreChatSessionsFromBackup()) {
            console.log('Restored chat sessions from backup after error');
        } else {
            chatSessions = [];
        }
    }
    
    // If no current chat session, create a default one
    if (chatSessions.length === 0) {
        createNewChatSession();
    } else {
        // Set the most recent chat as current
        currentChatId = chatSessions[0].id;
        updateRecentChatsList();
        
        // Load the current chat messages
        loadCurrentChatMessages();
    }
}

function createNewChatSession() {
    const chatId = 'chat_' + Date.now();
    const newSession = {
        id: chatId,
        title: 'New Chat',
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    // Add to beginning of array (most recent first)
    chatSessions.unshift(newSession);
    currentChatId = chatId;
    
    // Save to localStorage
    localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
    
    // Update UI
    updateRecentChatsList();
    clearChatMessages();
    
    // Add welcome message
    addMessageToChat("Hello! I'm your AI assistant powered by Google Gemini. How can I help you today?", 'ai');
}

function loadCurrentChatMessages() {
    if (!currentChatId) return;
    
    const chatIndex = chatSessions.findIndex(chat => chat.id === currentChatId);
    if (chatIndex === -1) return;
    
    const chat = chatSessions[chatIndex];
    
    // Clear current messages completely
    clearChatMessages();
    
    // Load messages from ONLY the current chat session
    if (chat.messages.length === 0) {
        // Add welcome message for empty chats
        addMessageToChat("Hello! I'm your AI assistant powered by Google Gemini. How can I help you today?", 'ai');
    } else {
        // Show loading indicator for conversation
        const chatMessages = document.getElementById('chatMessages');
        const loadingIndicator = document.createElement('div');
        loadingIndicator.className = 'conversation-loading';
        loadingIndicator.innerHTML = `
            <div class="loading-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
            <span>Loading conversation...</span>
        `;
        chatMessages.appendChild(loadingIndicator);
        
        // Load existing messages in chronological order (oldest first)
        // Only show messages from this specific chat session
        chat.messages.forEach((msg, index) => {
            // Add a small delay between messages to create natural conversation flow
            setTimeout(() => {
                // Remove loading indicator on first message
                if (index === 0) {
                    const loading = chatMessages.querySelector('.conversation-loading');
                    if (loading) {
                        loading.remove();
                    }
                }
                addMessageToChat(msg.content, msg.sender, null, true, msg.imageData);
            }, index * 150 + 500); // 500ms initial delay, then 150ms between messages
        });
    }
}

function startNewChat() {
    // Save current chat if it has messages
    saveCurrentChat();
    
    // Clear any existing messages completely
    clearChatMessages();
    
    // Create new chat session
    createNewChatSession();
    
    // Update UI
    updateRecentChatsList();
    
    // Close recent tab if open
    if (recentTabOpen) {
        toggleRecentTab();
    }
    
    console.log('New chat started!');
}

function saveCurrentChat() {
    if (!currentChatId) return;
    
    const chatIndex = chatSessions.findIndex(chat => chat.id === currentChatId);
    if (chatIndex === -1) return;
    
    // Get current messages from DOM with enhanced content extraction
    const messages = [];
    const messageElements = document.querySelectorAll('.message');
    
    messageElements.forEach(element => {
        const isUser = element.classList.contains('user-message');
        const messageContent = element.querySelector('.message-content');
        const time = element.querySelector('.message-time');
        const image = element.querySelector('.message-image');
        
        if (messageContent) {
            // Extract text content from all elements in message content
            let fullContent = '';
            
            // Get all text nodes and preserve structure
            const textElements = messageContent.querySelectorAll('p, div, span');
            if (textElements.length > 0) {
                fullContent = Array.from(textElements)
                    .map(el => el.textContent.trim())
                    .filter(text => text.length > 0)
                    .join('\n');
            } else {
                fullContent = messageContent.textContent.trim();
            }
            
            // Extract code blocks if present
            const codeBlocks = messageContent.querySelectorAll('.code-block');
            if (codeBlocks.length > 0) {
                codeBlocks.forEach(codeBlock => {
                    const language = codeBlock.querySelector('.code-language')?.textContent || 'code';
                    const codeContent = codeBlock.querySelector('.code-content')?.textContent || '';
                    fullContent += `\n\n\`\`\`${language}\n${codeContent}\n\`\`\``;
                });
            }
            
            // Extract inline code
            const inlineCode = messageContent.querySelectorAll('.inline-code');
            if (inlineCode.length > 0) {
                inlineCode.forEach(code => {
                    const originalText = code.textContent;
                    const codeText = `\`${originalText}\``;
                    fullContent = fullContent.replace(originalText, codeText);
                });
            }
            
            if (fullContent.trim()) {
                messages.push({
                    sender: isUser ? 'user' : 'ai',
                    content: fullContent.trim(),
                    timestamp: time ? time.textContent : new Date().toLocaleTimeString(),
                    hasImage: !!image,
                    imageData: image ? image.src : null,
                    messageCount: messages.length + 1,
                    savedAt: new Date().toISOString()
                });
            }
        }
    });
    
    // Update chat session with complete history
    chatSessions[chatIndex].messages = messages;
    chatSessions[chatIndex].updatedAt = new Date().toISOString();
    chatSessions[chatIndex].messageCount = messages.length;
    chatSessions[chatIndex].lastSaved = new Date().toISOString();
    
    // Update title if it's still "New Chat" and has user messages
    if (chatSessions[chatIndex].title === 'New Chat' && messages.length > 0) {
        const firstUserMessage = messages.find(msg => msg.sender === 'user');
        if (firstUserMessage) {
            chatSessions[chatIndex].title = firstUserMessage.content.substring(0, 30) + (firstUserMessage.content.length > 30 ? '...' : '');
        }
    }
    
    // Save to localStorage with error handling
    try {
        localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
        backupChatSessions(); // Create backup after successful save
        console.log('Chat saved successfully:', {
            title: chatSessions[chatIndex].title,
            messageCount: messages.length,
            lastSaved: chatSessions[chatIndex].lastSaved
        });
    } catch (error) {
        console.error('Failed to save chat to localStorage:', error);
        // Try to restore from backup
        if (restoreChatSessionsFromBackup()) {
            console.error('Chat restored from backup. Please try again.');
        } else {
            console.error('Failed to save chat. Please try again.');
        }
    }
}

function autoSaveCurrentChat() {
    // Only auto-save if there are messages in the current chat
    const messageElements = document.querySelectorAll('.message');
    if (messageElements.length > 0 && currentChatId) {
        saveCurrentChat();
        console.log('Auto-saved current chat');
    }
}

function backupChatSessions() {
    // Create a backup of chat sessions in case of localStorage issues
    try {
        const backup = {
            timestamp: new Date().toISOString(),
            sessions: chatSessions
        };
        localStorage.setItem('chatSessionsBackup', JSON.stringify(backup));
    } catch (error) {
        console.error('Failed to create chat backup:', error);
    }
}

function restoreChatSessionsFromBackup() {
    // Try to restore from backup if main storage fails
    try {
        const backup = localStorage.getItem('chatSessionsBackup');
        if (backup) {
            const backupData = JSON.parse(backup);
            chatSessions = backupData.sessions;
            console.log('Restored chat sessions from backup');
            return true;
        }
    } catch (error) {
        console.error('Failed to restore from backup:', error);
    }
    return false;
}

function switchToChat(chatId) {
    // Save current chat
    saveCurrentChat();
    
    // Find and switch to the selected chat
    const chatIndex = chatSessions.findIndex(chat => chat.id === chatId);
    if (chatIndex === -1) return;
    
    // Set current chat ID
    currentChatId = chatId;
    
    // Clear any existing messages completely before loading new ones
    clearChatMessages();
    
    // Load messages from ONLY the selected chat session
    loadCurrentChatMessages();
    
    // Update UI
    updateRecentChatsList();
    
    // Close recent tab
    if (recentTabOpen) {
        toggleRecentTab();
    }
}

function deleteChat(chatId, event) {
    event.stopPropagation(); // Prevent switching to chat when deleting
    
    // Instead of deleting individual chat, delete all chats permanently
    deleteAllConversations();
}

// Individual chat deletion functions removed - now using deleteAllConversations() for permanent deletion

async function deleteAllConversations() {
    // Show confirmation dialog
    const confirmed = confirm(
        'Are you sure you want to delete ALL conversations permanently?\n\n' +
        'This action cannot be undone and will permanently remove:\n' +
        '• All chat history from database\n' +
        '• All saved conversations\n' +
        '• All message data\n\n' +
        'Click OK to proceed with permanent deletion.'
    );
    
    if (!confirmed) {
        console.log('Delete all conversations cancelled');
        return;
    }
    
    try {
        // Show loading indicator
        showLoading('Deleting all conversations...');
        
        // Delete all chat history from database
        const response = await fetch('/api/chat/history', {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (!response.ok) {
            console.error('Failed to delete all chat history from database');
        }
        
        // Clear all chat sessions
        chatSessions = [];
        currentChatId = null;
        
        // Clear localStorage completely
        localStorage.removeItem('chatSessions');
        localStorage.removeItem('chatSessionsBackup');
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        
        // Create a new chat session
        createNewChatSession();
        
        // Update UI
        updateRecentChatsList();
        
        // Close recent tab if open
        if (recentTabOpen) {
            toggleRecentTab();
        }
        
        // Hide loading
        hideLoading();
        
        console.log('All conversations deleted permanently!');
        
        // Show success message
        alert('All conversations have been permanently deleted!');
        
    } catch (error) {
        console.error('Error deleting all conversations:', error);
        
        // Hide loading
        hideLoading();
        
        // Still clear local data even if database deletion fails
        chatSessions = [];
        currentChatId = null;
        localStorage.removeItem('chatSessions');
        localStorage.removeItem('chatSessionsBackup');
        createNewChatSession();
        updateRecentChatsList();
        if (recentTabOpen) {
            toggleRecentTab();
        }
        
        alert('Conversations deleted locally. Some data may still exist on the server.');
    }
}

function updateRecentChatsList() {
    const recentChatsList = document.getElementById('recentChatsList');
    if (!recentChatsList) return;
    
    // Clear current list
    recentChatsList.innerHTML = '';
    
    // Add each chat session
    chatSessions.forEach(chat => {
        const chatItem = document.createElement('div');
        chatItem.className = `chat-item ${chat.id === currentChatId ? 'active' : ''}`;
        chatItem.onclick = () => switchToChat(chat.id);
        
        const lastMessage = chat.messages.length > 0 ? chat.messages[chat.messages.length - 1] : null;
        const preview = lastMessage ? lastMessage.content : 'No messages yet';
        
        chatItem.innerHTML = `
            <div class="chat-item-title">${chat.title}</div>
            <div class="chat-item-preview">${preview}</div>
            <div class="chat-item-meta">
                <span class="chat-item-time">${formatChatTime(chat.updatedAt)}</span>
                <span class="chat-item-count">${chat.messageCount || chat.messages.length} messages</span>
            </div>
        `;
        
        recentChatsList.appendChild(chatItem);
    });
}

function formatChatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
        return 'Just now';
    } else if (diffInHours < 24) {
        return `${Math.floor(diffInHours)}h ago`;
    } else if (diffInHours < 168) { // 7 days
        return `${Math.floor(diffInHours / 24)}d ago`;
    } else {
        return date.toLocaleDateString();
    }
}

// Recent Tab Functions
function toggleRecentTab() {
    const tabContent = document.getElementById('recentTabContent');
    const tabToggleBtn = document.querySelector('.tab-toggle-btn');
    const tabToggleIcon = document.getElementById('tabToggleIcon');
    
    if (recentTabOpen) {
        tabContent.classList.remove('open');
        tabToggleBtn.classList.remove('open');
        recentTabOpen = false;
    } else {
        tabContent.classList.add('open');
        tabToggleBtn.classList.add('open');
        recentTabOpen = true;
        updateRecentChatsList();
    }
}

// Message Content Processing Functions
function processMessageContent(message) {
    const container = document.createElement('div');
    
    // Enhanced regex to detect code blocks with better language detection
    const codeBlockRegex = /```(\w+)?\s*\n?([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;
    
    while ((match = codeBlockRegex.exec(message)) !== null) {
        // Add text before code block
        if (match.index > lastIndex) {
            const textPart = message.substring(lastIndex, match.index);
            if (textPart.trim()) {
                parts.push({ type: 'text', content: textPart });
            }
        }
        
        // Process code block
        const language = match[1] || 'text';
        const code = match[2].trim();
        
        // Check if this is input code (programming code) or output
        const codeType = determineCodeType(code, language);
        parts.push({ 
            type: 'code', 
            language: language, 
            content: code, 
            codeType: codeType 
        });
        
        lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (lastIndex < message.length) {
        const textPart = message.substring(lastIndex);
        if (textPart.trim()) {
            parts.push({ type: 'text', content: textPart });
        }
    }
    
    // If no code blocks found, treat entire message as text
    if (parts.length === 0) {
        parts.push({ type: 'text', content: message });
    }
    
    // Process each part
    parts.forEach(part => {
        if (part.type === 'code') {
            // Only show input code, skip output
            if (part.codeType === 'input') {
                const codeBlock = createCodeBlock(part.language, part.content);
                container.appendChild(codeBlock);
            }
        } else {
            const textElement = createTextElement(part.content);
            container.appendChild(textElement);
        }
    });
    
    return container;
}

function determineCodeType(code, language) {
    // Check for common output patterns
    const outputPatterns = [
        /^Output:/i,
        /^Result:/i,
        /^Console output:/i,
        /^Terminal output:/i,
        /^Execution result:/i,
        /^Running:/i,
        /^Compiling:/i,
        /^Building:/i,
        /^Error:/i,
        /^Warning:/i,
        /^Traceback/i,
        /^Exception in thread/i,
        /^Process finished/i,
        /^Program exited/i,
        /^\$ /, // Shell prompt
        /^C:\\>/, // Windows prompt
        /^PS /, // PowerShell prompt
        /^>>> /, // Python REPL
        /^In \[/i, // Jupyter notebook
        /^\d+:\d+:\d+/, // Timestamp patterns
        /^\[.*\]/, // Log patterns
        /^HTTP\/\d+\.\d+/, // HTTP responses
        /^Content-Type:/i,
        /^Status:/i,
        /^Response:/i
    ];
    
    // Check if code starts with output patterns
    for (const pattern of outputPatterns) {
        if (pattern.test(code)) {
            return 'output';
        }
    }
    
    // Check for programming language keywords (indicates input code)
    const programmingKeywords = {
        'javascript': ['function', 'const', 'let', 'var', 'class', 'import', 'export', 'async', 'await'],
        'python': ['def', 'class', 'import', 'from', 'if', 'for', 'while', 'try', 'except'],
        'java': ['public', 'private', 'class', 'interface', 'import', 'package', 'static'],
        'cpp': ['#include', 'using', 'namespace', 'class', 'struct', 'int', 'void', 'main'],
        'c': ['#include', 'int', 'void', 'main', 'printf', 'scanf', 'struct'],
        'html': ['<html', '<head', '<body', '<div', '<span', '<p', '<h1'],
        'css': ['@media', '@keyframes', '.', '#', 'body', 'div', 'span'],
        'sql': ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'DROP'],
        'json': ['{', '}', '[', ']', '"', 'true', 'false', 'null']
    };
    
    const langKeywords = programmingKeywords[language.toLowerCase()] || [];
    const hasKeywords = langKeywords.some(keyword => 
        code.toLowerCase().includes(keyword.toLowerCase())
    );
    
    // If it has programming keywords, it's likely input code
    if (hasKeywords) {
        return 'input';
    }
    
    // Check for code structure patterns
    const codeStructurePatterns = [
        /^[\s]*[a-zA-Z_$][a-zA-Z0-9_$]*\s*[=\(]/, // Variable assignment or function call
        /^[\s]*[a-zA-Z_$][a-zA-Z0-9_$]*\s*\{/, // Function or object definition
        /^[\s]*[a-zA-Z_$][a-zA-Z0-9_$]*\s*\(/, // Function definition
        /^[\s]*#/, // Preprocessor directives
        /^[\s]*\/\//, // Comments
        /^[\s]*\/\*/, // Block comments
        /^[\s]*<[a-zA-Z]/, // HTML tags
        /^[\s]*[a-zA-Z-]+\s*:/, // CSS properties
        /^[\s]*SELECT\s+/i, // SQL queries
        /^[\s]*\{[\s\S]*\}/, // JSON objects
        /^[\s]*\[[\s\S]*\]/ // JSON arrays
    ];
    
    const hasStructure = codeStructurePatterns.some(pattern => pattern.test(code));
    
    return hasStructure ? 'input' : 'output';
}

function createCodeBlock(language, code) {
    const codeBlock = document.createElement('div');
    codeBlock.className = 'code-block';
    
    // Create header
    const header = document.createElement('div');
    header.className = 'code-header';
    
    const languageSpan = document.createElement('span');
    languageSpan.className = 'code-language';
    languageSpan.textContent = language;
    
    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-code-btn';
    copyBtn.innerHTML = '<i class="fas fa-copy"></i> Copy';
    copyBtn.onclick = () => copyCodeToClipboard(code, copyBtn);
    
    header.appendChild(languageSpan);
    header.appendChild(copyBtn);
    
    // Create content
    const content = document.createElement('div');
    content.className = 'code-content';
    content.textContent = code;
    
    // Apply basic syntax highlighting
    applySyntaxHighlighting(content, language);
    
    codeBlock.appendChild(header);
    codeBlock.appendChild(content);
    
    return codeBlock;
}

function createTextElement(text) {
    const textElement = document.createElement('div');
    
    // Process inline code (backticks)
    const processedText = text.replace(/`([^`]+)`/g, '<span class="inline-code">$1</span>');
    textElement.innerHTML = processedText;
    
    return textElement;
}

function applySyntaxHighlighting(element, language) {
    const code = element.textContent;
    let highlightedCode = code;
    
    // Basic syntax highlighting for common languages
    switch (language.toLowerCase()) {
        case 'javascript':
        case 'js':
            highlightedCode = highlightJavaScript(code);
            break;
        case 'python':
        case 'py':
            highlightedCode = highlightPython(code);
            break;
        case 'html':
            highlightedCode = highlightHTML(code);
            break;
        case 'css':
            highlightedCode = highlightCSS(code);
            break;
        case 'json':
            highlightedCode = highlightJSON(code);
            break;
    }
    
    element.innerHTML = highlightedCode;
}

function highlightJavaScript(code) {
    return code
        .replace(/\b(function|const|let|var|if|else|for|while|return|class|import|export|from|async|await|try|catch|finally|throw|new|this|super|extends|implements|interface|type|enum|namespace|module|require|exports|default|public|private|protected|static|readonly|abstract|constructor|get|set|delete|typeof|instanceof|in|of|with|debugger|break|continue|switch|case|do|yield|void|null|undefined|true|false|Infinity|NaN)\b/g, '<span class="keyword">$1</span>')
        .replace(/(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g, '<span class="string">$1$2$1</span>')
        .replace(/\/\/.*$/gm, '<span class="comment">$&</span>')
        .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
        .replace(/\b\d+(\.\d+)?\b/g, '<span class="number">$&</span>')
        .replace(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?=\()/g, '<span class="function">$1</span>');
}

function highlightPython(code) {
    return code
        .replace(/\b(def|class|if|elif|else|for|while|try|except|finally|with|import|from|as|return|yield|lambda|and|or|not|in|is|None|True|False|pass|break|continue|raise|assert|del|global|nonlocal)\b/g, '<span class="keyword">$1</span>')
        .replace(/(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g, '<span class="string">$1$2$1</span>')
        .replace(/#.*$/gm, '<span class="comment">$&</span>')
        .replace(/\b\d+(\.\d+)?\b/g, '<span class="number">$&</span>')
        .replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*(?=\()/g, '<span class="function">$1</span>');
}

function highlightHTML(code) {
    return code
        .replace(/&lt;(\/?[a-zA-Z][^&gt;]*)&gt;/g, '<span class="keyword">&lt;$1&gt;</span>')
        .replace(/(["'])((?:\\.|(?!\1)[^\\])*?)\1/g, '<span class="string">$1$2$1</span>')
        .replace(/&lt;!--[\s\S]*?--&gt;/g, '<span class="comment">$&</span>');
}

function highlightCSS(code) {
    return code
        .replace(/([.#]?[a-zA-Z-]+)\s*\{/g, '<span class="function">$1</span> {')
        .replace(/([a-zA-Z-]+)\s*:/g, '<span class="variable">$1</span>:')
        .replace(/(["'])((?:\\.|(?!\1)[^\\])*?)\1/g, '<span class="string">$1$2$1</span>')
        .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>');
}

function highlightJSON(code) {
    return code
        .replace(/(["'])((?:\\.|(?!\1)[^\\])*?)\1(?=\s*:)/g, '<span class="variable">$1$2$1</span>')
        .replace(/(["'])((?:\\.|(?!\1)[^\\])*?)\1/g, '<span class="string">$1$2$1</span>')
        .replace(/\b(true|false|null)\b/g, '<span class="keyword">$1</span>')
        .replace(/\b\d+(\.\d+)?\b/g, '<span class="number">$&</span>');
}

function copyCodeToClipboard(code, button) {
    navigator.clipboard.writeText(code).then(() => {
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-check"></i> Copied!';
        button.classList.add('copied');
        
        setTimeout(() => {
            button.innerHTML = originalText;
            button.classList.remove('copied');
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy code: ', err);
        console.error('Failed to copy code to clipboard');
    });
}

// Enhanced loadChatHistory function that integrates server history with local sessions
async function loadChatHistoryWithSessions() {
    try {
        // Initialize local chat sessions first
        initializeChatSessions();
        
        // Load server history and convert to sessions
        const response = await fetch('/api/chat/history', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('Server chat history loaded:', data.history.length, 'messages');
            
            // Convert server history to chat sessions format
            const serverChatSessions = convertServerHistoryToSessions(data.history);
            
            // Merge with existing local sessions
            mergeServerHistoryWithLocalSessions(serverChatSessions);
            
            // Update the current chat if it exists
            if (currentChatId) {
                loadCurrentChatMessages();
            }
        } else {
            console.log('Server history unavailable, using local sessions only');
        }
    } catch (error) {
        console.error('Error loading chat history with sessions:', error);
        // Fallback to local sessions only
    }
}

// Convert server chat history to chat sessions format
function convertServerHistoryToSessions(serverHistory) {
    const sessionMap = new Map();
    
    // Group messages by session_id
    serverHistory.forEach((chat) => {
        const sessionId = chat.session_id || `session_${chat.id}`;
        
        if (!sessionMap.has(sessionId)) {
            sessionMap.set(sessionId, {
                id: sessionId,
                title: `Chat ${sessionId.split('_').pop()}`,
                messages: [],
                createdAt: chat.created_at,
                updatedAt: chat.created_at,
                messageCount: 0,
                serverSessionId: sessionId,
                source: 'server'
            });
        }
        
        const session = sessionMap.get(sessionId);
        const chatTime = new Date(chat.created_at);
        
        // Add user message
        if (chat.user_message) {
            session.messages.push({
                content: chat.user_message,
                sender: 'user',
                timestamp: chatTime.toISOString(),
                imageData: chat.image_data
            });
        }
        
        // Add AI response
        if (chat.ai_response) {
            session.messages.push({
                content: chat.ai_response,
                sender: 'ai',
                timestamp: chatTime.toISOString()
            });
        }
        
        session.messageCount += (chat.user_message ? 1 : 0) + (chat.ai_response ? 1 : 0);
        session.updatedAt = chatTime.toISOString();
    });
    
    // Convert map to array and sort by updatedAt
    return Array.from(sessionMap.values()).sort((a, b) => 
        new Date(b.updatedAt) - new Date(a.updatedAt)
    );
}

// Merge server history with local sessions
function mergeServerHistoryWithLocalSessions(serverSessions) {
    // Get existing local sessions
    const localSessions = JSON.parse(localStorage.getItem('chatSessions')) || [];
    
    // Filter out local sessions that might be duplicates of server sessions
    const filteredLocalSessions = localSessions.filter(localSession => {
        // Keep local sessions that are not duplicates of server sessions
        return !serverSessions.some(serverSession => 
            serverSession.title === localSession.title &&
            Math.abs(new Date(serverSession.createdAt) - new Date(localSession.createdAt)) < 60000 // 1 minute tolerance
        );
    });
    
    // Combine server sessions with filtered local sessions
    const allSessions = [...serverSessions, ...filteredLocalSessions];
    
    // Sort by updatedAt (most recent first)
    allSessions.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    
    // Update the global chatSessions array
    chatSessions = allSessions;
    
    // Save to localStorage
    localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
    
    console.log('Merged chat sessions:', {
        serverSessions: serverSessions.length,
        localSessions: filteredLocalSessions.length,
        totalSessions: allSessions.length
    });
}
