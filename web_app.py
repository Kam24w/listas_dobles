from flask import Flask, jsonify, render_template, request

from editor_core import TextEditor


class EditorService:
    def __init__(self):
        self.editor = TextEditor()

    def reset(self) -> None:
        self.editor = TextEditor()

    def get_payload(self) -> dict:
        return {**self.editor.get_state(), "nodes": self.editor.get_nodes()}

    def apply_action(self, action: str, symbol: str = "") -> None:
        if action == "insert":
            if symbol:
                self.editor.insert_character(symbol)
            return

        handlers = {
            "delete": self.editor.delete_character,
            "move_left": self.editor.move_cursor_left,
            "move_right": self.editor.move_cursor_right,
            "move_start": self.editor.move_cursor_to_start,
            "move_end": self.editor.move_cursor_to_end,
            "clear": self.reset,
        }

        handler = handlers.get(action)
        if handler:
            handler()


def create_app() -> Flask:
    app = Flask(__name__)
    service = EditorService()

    @app.get("/")
    def index():
        return render_template("index.html")

    @app.get("/state")
    def state():
        return jsonify(service.get_payload())

    @app.post("/action")
    def action():
        data = request.get_json(silent=True) or {}
        operation = data.get("action", "")
        symbol = data.get("symbol", "")
        service.apply_action(operation, symbol)
        return jsonify(service.get_payload())

    return app
