const messageInput =
    document.getElementById("messageInput");

const messages =
    document.getElementById("messages");

const welcome =
    document.getElementById("welcome");


// =========================
// NAVIGATION
// =========================

function showSection(sectionId) {

    document
        .querySelectorAll(".section")
        .forEach(section => {

            section.classList.remove("active");

        });


    document
        .querySelectorAll(".nav-item")
        .forEach(button => {

            button.classList.remove("active");

        });


    document
        .getElementById(sectionId)
        .classList
        .add("active");


    event.currentTarget
        .classList
        .add("active");


    if (sectionId === "tasks") {
        loadTasks();
    }

    if (sectionId === "notes") {
        loadNotes();
    }

    if (sectionId === "memory") {
        loadMemory();
    }

}


// =========================
// CHAT
// =========================

function useSuggestion(text) {

    messageInput.value = text;

    sendMessage();

}


messageInput.addEventListener(
    "keydown",
    function (event) {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            sendMessage();

        }

    }
);


function addMessage(text, sender) {

    const message =
        document.createElement("div");

    message.className =
        `message ${sender}`;


    const avatar =
        document.createElement("div");

    avatar.className =
        "avatar";

    avatar.textContent =
        sender === "ai"
            ? "N"
            : "U";


    const bubble =
        document.createElement("div");

    bubble.className =
        "bubble";

    bubble.textContent =
        text;


    message.appendChild(avatar);

    message.appendChild(bubble);


    messages.appendChild(message);


    messages.scrollTop =
        messages.scrollHeight;


    return message;

}


function showThinking() {

    return addMessage(
        "Thinking...",
        "ai"
    );

}


async function sendMessage() {

    const text =
        messageInput.value.trim();


    if (!text) {
        return;
    }


    if (welcome) {
        welcome.style.display = "none";
    }


    addMessage(
        text,
        "user"
    );


    messageInput.value = "";

    messageInput.disabled = true;


    const thinkingMessage =
        showThinking();


    try {

        const response =
            await fetch("/chat", {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body: JSON.stringify({

                    message: text

                })

            });


        const data =
            await response.json();


        thinkingMessage.remove();


        if (data.success) {

            addMessage(
                data.reply,
                "ai"
            );


            speakText(
                data.reply
            );

        } else {

            addMessage(
                "Error: " + data.reply,
                "ai"
            );

        }

    }

    catch (error) {

        thinkingMessage.remove();


        addMessage(
            "Connection error. Make sure the NOVA server is running.",
            "ai"
        );

    }


    messageInput.disabled = false;

    messageInput.focus();

}


// =========================
// CLEAR CHAT
// =========================

async function clearChat() {

    await fetch(
        "/clear-chat",
        {
            method: "POST"
        }
    );


    messages.innerHTML = `

        <div
            class="welcome"
            id="welcome"
        >

            <div class="nova-orb">

                <div class="orb-inner">
                    N
                </div>

            </div>

            <h1>
                New mission started.
            </h1>

            <p>
                What would you like NOVA to help you accomplish?
            </p>

        </div>

    `;

}


// =========================
// VOICE INPUT
// =========================

function startVoice() {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;


    if (!SpeechRecognition) {

        alert(
            "Voice recognition is not supported in this browser. Try Google Chrome."
        );

        return;

    }


    const recognition =
        new SpeechRecognition();


    recognition.lang =
        "en-US";


    recognition.start();


    recognition.onresult =
        function (event) {

            const transcript =
                event
                    .results[0][0]
                    .transcript;


            messageInput.value =
                transcript;


            sendMessage();

        };


    recognition.onerror =
        function () {

            alert(
                "Voice recognition failed. Please try again."
            );

        };

}


// =========================
// VOICE OUTPUT
// =========================

function speakText(text) {

    if (
        !("speechSynthesis" in window)
    ) {
        return;
    }


    window
        .speechSynthesis
        .cancel();


    const speech =
        new SpeechSynthesisUtterance(
            text
        );


    speech.rate =
        1;


    speech.pitch =
        1;


    window
        .speechSynthesis
        .speak(
            speech
        );

}


// =========================
// TASKS
// =========================

async function loadTasks() {

    const response =
        await fetch("/tasks");


    const tasks =
        await response.json();


    const list =
        document.getElementById("taskList");


    list.innerHTML = "";


    tasks.forEach(task => {

        const item =
            document.createElement("div");


        item.className =
            "item";


        item.innerHTML = `

            <input
                type="checkbox"
                ${task.completed ? "checked" : ""}
                onchange="toggleTask(${task.id})"
            >

            <div
                class="item-text
                ${task.completed ? "completed" : ""}"
            >

                ${escapeHtml(task.text)}

            </div>

            <button
                class="delete-btn"
                onclick="deleteTask(${task.id})"
            >
                ✕
            </button>

        `;


        list.appendChild(item);

    });

}


async function addTask() {

    const input =
        document.getElementById("taskInput");


    const task =
        input.value.trim();


    if (!task) {
        return;
    }


    await fetch(
        "/tasks",
        {

            method: "POST",

            headers: {

                "Content-Type":
                    "application/json"

            },

            body: JSON.stringify({

                task: task

            })

        }
    );


    input.value = "";


    loadTasks();

}


async function toggleTask(id) {

    await fetch(
        `/tasks/${id}`,
        {

            method: "PUT"

        }
    );


    loadTasks();

}


async function deleteTask(id) {

    await fetch(
        `/tasks/${id}`,
        {

            method: "DELETE"

        }
    );


    loadTasks();

}


// =========================
// NOTES
// =========================

async function loadNotes() {

    const response =
        await fetch("/notes");


    const notes =
        await response.json();


    const list =
        document.getElementById("noteList");


    list.innerHTML = "";


    notes
        .reverse()
        .forEach(note => {

            const item =
                document.createElement("div");


            item.className =
                "item";


            item.innerHTML = `

                <div class="item-text">

                    ${escapeHtml(note.text)}

                </div>

                <button
                    class="delete-btn"
                    onclick="deleteNote(${note.id})"
                >
                    ✕
                </button>

            `;


            list.appendChild(item);

        });

}


async function addNote() {

    const input =
        document.getElementById("noteInput");


    const note =
        input.value.trim();


    if (!note) {
        return;
    }


    await fetch(
        "/notes",
        {

            method: "POST",

            headers: {

                "Content-Type":
                    "application/json"

            },

            body: JSON.stringify({

                note: note

            })

        }
    );


    input.value = "";


    loadNotes();

}


async function deleteNote(id) {

    await fetch(
        `/notes/${id}`,
        {

            method: "DELETE"

        }
    );


    loadNotes();

}


// =========================
// MEMORY
// =========================

async function loadMemory() {

    const response =
        await fetch("/memory");


    const memories =
        await response.json();


    const list =
        document.getElementById("memoryList");


    list.innerHTML = "";


    memories
        .reverse()
        .forEach(memory => {

            const item =
                document.createElement("div");


            item.className =
                "item";


            item.innerHTML = `

                <div class="item-text">

                    🧠
                    ${escapeHtml(memory.text)}

                </div>

                <button
                    class="delete-btn"
                    onclick="deleteMemory(${memory.id})"
                >
                    ✕
                </button>

            `;


            list.appendChild(item);

        });

}


async function addMemory() {

    const input =
        document.getElementById("memoryInput");


    const memory =
        input.value.trim();


    if (!memory) {
        return;
    }


    await fetch(
        "/memory",
        {

            method: "POST",

            headers: {

                "Content-Type":
                    "application/json"

            },

            body: JSON.stringify({

                memory: memory

            })

        }
    );


    input.value = "";


    loadMemory();

}


async function deleteMemory(id) {

    await fetch(
        `/memory/${id}`,
        {

            method: "DELETE"

        }
    );


    loadMemory();

}


// =========================
// AGENT MODE
// =========================

async function runAgent() {

    const input =
        document.getElementById("agentInput");


    const output =
        document.getElementById("agentOutput");


    const mission =
        input.value.trim();


    if (!mission) {

        output.textContent =
            "Please enter a mission.";

        return;

    }


    output.textContent =
        "NOVA is analyzing the mission...";


    try {

        const response =
            await fetch(
                "/chat",
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        message:
                        `You are in AGENT MODE.

Mission:

${mission}

Break this mission into:

1. Goal analysis
2. Step-by-step execution plan
3. Required tools or technologies
4. Potential problems
5. Recommended first action

Be practical and detailed.`

                    })

                }
            );


        const data =
            await response.json();


        output.textContent =
            data.success
                ? data.reply
                : "Error: " + data.reply;

    }

    catch (error) {

        output.textContent =
            "Agent connection failed.";

    }

}


// =========================
// SAFE TEXT
// =========================

function escapeHtml(text) {

    const div =
        document.createElement("div");


    div.textContent =
        text;


    return div.innerHTML;

}