from flask import Flask, render_template, request, session, redirect, url_for, jsonify
from dotenv import load_dotenv
from markupsafe import Markup, escape
import os

load_dotenv()

from app.components.rag import get_rag_chain

app = Flask(__name__)
app.secret_key = os.urandom(24)

def nl2br(value):
    text = str(value).replace("\r\n", "\n")
    return escape(text).replace("\n", Markup("<br>\n"))

app.jinja_env.filters['nl2br'] = nl2br

try:
    qa_chain = get_rag_chain()
    print("RAG loaded successfully")
except Exception as e:
    print(f"Failed to load RAG: {e}")
    qa_chain = None


@app.route("/", methods=["GET", "POST"])
def index():
    if "messages" not in session:
        session["messages"] = []

    if request.method == "POST":
        user_input = (request.form.get("prompt") or "").strip()

        if user_input:
            messages = list(session.get("messages", []))

            messages.append({
                "role": "user",
                "content": user_input
            })

            try:
                if qa_chain is None:
                    raise Exception("RAG not initialized")

                response = qa_chain.invoke({"query": user_input})
                result = response.get("result", "No response")

                messages.append({
                    "role": "assistant",
                    "content": result
                })

            except Exception as e:
                error_msg = f"Error: {str(e)}"

                return render_template(
                    "index.html",
                    messages=messages,
                    error=error_msg
                )

            session["messages"] = messages
            return redirect(url_for("index"))

    return render_template(
        "index.html",
        messages=session.get("messages", [])
    )

@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json(silent=True) or {}
    user_input = (data.get("prompt") or request.form.get("prompt") or "").strip()

    if not user_input:
        return jsonify({"error": "Please enter a question."}), 400

    messages = list(session.get("messages", []))
    messages.append({
        "role": "user",
        "content": user_input
    })

    if qa_chain is None:
        return jsonify({"error": "RAG not initialized"}), 503

    try:
        response = qa_chain.invoke({"query": user_input})
        result = response.get("result", "No response")

        messages.append({
            "role": "assistant",
            "content": result
        })
        session["messages"] = messages

        return jsonify({"answer": result})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/clear", methods=["GET", "POST"])
def clear():
    session.pop("messages", None)
    if request.method == "POST" or "application/json" in request.headers.get("Accept", ""):
        return jsonify({"cleared": True})
    return redirect(url_for("index"))

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False,
        use_reloader=False
    )