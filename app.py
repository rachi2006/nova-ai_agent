import os
import json
from datetime import datetime

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from openai import OpenAI


# =========================
# CONFIGURATION
# =========================

load_dotenv()

app = Flask(__name__)

api_key = os.getenv("NVIDIA_API_KEY")

client = OpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=api_key
)


MODEL = "nvidia/nemotron-3-ultra-550b-a55b"

DATA_FOLDER = "data"
TASKS_FILE = os.path.join(DATA_FOLDER, "tasks.json")
NOTES_FILE = os.path.join(DATA_FOLDER, "notes.json")
MEMORY_FILE = os.path.join(DATA_FOLDER, "memories.json")


# =========================
# CREATE DATA FILES
# =========================

os.makedirs(DATA_FOLDER, exist_ok=True)


def create_file_if_missing(filename):
    if not os.path.exists(filename):
        with open(filename, "w", encoding="utf-8") as file:
            json.dump([], file)


create_file_if_missing(TASKS_FILE)
create_file_if_missing(NOTES_FILE)
create_file_if_missing(MEMORY_FILE)


# =========================
# FILE FUNCTIONS
# =========================

def load_data(filename):
    try:
        with open(filename, "r", encoding="utf-8") as file:
            return json.load(file)
    except:
        return []


def save_data(filename, data):
    with open(filename, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4)


# =========================
# CONVERSATION MEMORY
# =========================

conversation_history = []


def get_agent_memory():
    memories = load_data(MEMORY_FILE)

    if not memories:
        return "No saved memories yet."

    return "\n".join(
        f"- {memory['text']}"
        for memory in memories[-20:]
    )


# =========================
# ROUTES
# =========================

@app.route("/")
def home():
    return render_template("index.html")


# =========================
# CHAT
# =========================

@app.route("/chat", methods=["POST"])
def chat():

    try:
        data = request.get_json()

        user_message = data.get("message", "").strip()

        if not user_message:
            return jsonify({
                "success": False,
                "reply": "Please enter a message."
            })


        agent_memory = get_agent_memory()


        system_prompt = f"""
You are NOVA, an advanced personal AI agent.

Your personality:
- Intelligent
- Friendly
- Professional
- Proactive
- Clear and concise

Your capabilities:
- Help with coding
- Explain concepts
- Plan projects
- Assist with tasks
- Help with research
- Analyze ideas
- Support productivity

Important:
- Never pretend you completed a real-world action unless you actually have access to perform it.
- Be honest about your capabilities.
- Give structured answers when useful.

Saved user memories:
{agent_memory}
"""


        messages = [
            {
                "role": "system",
                "content": system_prompt
            }
        ]

        messages.extend(conversation_history[-10:])

        messages.append({
            "role": "user",
            "content": user_message
        })


        completion = client.chat.completions.create(
            model=MODEL,
            messages=messages,
            temperature=0.7,
            max_tokens=1500
        )


        reply = completion.choices[0].message.content


        conversation_history.append({
            "role": "user",
            "content": user_message
        })

        conversation_history.append({
            "role": "assistant",
            "content": reply
        })


        return jsonify({
            "success": True,
            "reply": reply
        })


    except Exception as error:

        print("CHAT ERROR:", error)

        return jsonify({
            "success": False,
            "reply": str(error)
        }), 500


# =========================
# CLEAR CHAT
# =========================

@app.route("/clear-chat", methods=["POST"])
def clear_chat():

    global conversation_history

    conversation_history = []

    return jsonify({
        "success": True
    })


# =========================
# TASKS
# =========================

@app.route("/tasks", methods=["GET"])
def get_tasks():

    tasks = load_data(TASKS_FILE)

    return jsonify(tasks)


@app.route("/tasks", methods=["POST"])
def add_task():

    data = request.get_json()

    task_text = data.get("task", "").strip()

    if not task_text:
        return jsonify({
            "success": False
        })


    tasks = load_data(TASKS_FILE)


    task = {
        "id": int(datetime.now().timestamp() * 1000),
        "text": task_text,
        "completed": False
    }


    tasks.append(task)

    save_data(TASKS_FILE, tasks)


    return jsonify({
        "success": True,
        "task": task
    })


@app.route("/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):

    tasks = load_data(TASKS_FILE)


    for task in tasks:

        if task["id"] == task_id:

            task["completed"] = not task["completed"]


    save_data(TASKS_FILE, tasks)


    return jsonify({
        "success": True
    })


@app.route("/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):

    tasks = load_data(TASKS_FILE)

    tasks = [
        task for task in tasks
        if task["id"] != task_id
    ]


    save_data(TASKS_FILE, tasks)


    return jsonify({
        "success": True
    })


# =========================
# NOTES
# =========================

@app.route("/notes", methods=["GET"])
def get_notes():

    return jsonify(load_data(NOTES_FILE))


@app.route("/notes", methods=["POST"])
def add_note():

    data = request.get_json()

    note_text = data.get("note", "").strip()


    if not note_text:
        return jsonify({
            "success": False
        })


    notes = load_data(NOTES_FILE)


    note = {
        "id": int(datetime.now().timestamp() * 1000),
        "text": note_text,
        "created": datetime.now().strftime("%Y-%m-%d %H:%M")
    }


    notes.append(note)

    save_data(NOTES_FILE, notes)


    return jsonify({
        "success": True,
        "note": note
    })


@app.route("/notes/<int:note_id>", methods=["DELETE"])
def delete_note(note_id):

    notes = load_data(NOTES_FILE)


    notes = [
        note for note in notes
        if note["id"] != note_id
    ]


    save_data(NOTES_FILE, notes)


    return jsonify({
        "success": True
    })


# =========================
# AI MEMORY
# =========================

@app.route("/memory", methods=["GET"])
def get_memory():

    return jsonify(load_data(MEMORY_FILE))


@app.route("/memory", methods=["POST"])
def add_memory():

    data = request.get_json()

    memory_text = data.get("memory", "").strip()


    if not memory_text:

        return jsonify({
            "success": False
        })


    memories = load_data(MEMORY_FILE)


    memory = {
        "id": int(datetime.now().timestamp() * 1000),
        "text": memory_text,
        "created": datetime.now().strftime("%Y-%m-%d %H:%M")
    }


    memories.append(memory)

    save_data(MEMORY_FILE, memories)


    return jsonify({
        "success": True,
        "memory": memory
    })


@app.route("/memory/<int:memory_id>", methods=["DELETE"])
def delete_memory(memory_id):

    memories = load_data(MEMORY_FILE)


    memories = [
        memory for memory in memories
        if memory["id"] != memory_id
    ]


    save_data(MEMORY_FILE, memories)


    return jsonify({
        "success": True
    })


# =========================
# RUN APPLICATION
# =========================

if __name__ == "__main__":

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )