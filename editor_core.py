from __future__ import annotations


class Character:
    def __init__(self, symbol: str):
        self.symbol: str = symbol
        self.prev_character: Character | None = None
        self.next_character: Character | None = None

    def __repr__(self) -> str:
        return f"Character('{self.symbol}')"


class TextEditor:
    def __init__(self):
        self.head: Character | None = None
        self.tail: Character | None = None
        self.cursor: Character | None = None
        self.length: int = 0

    def insert_character(self, symbol: str) -> None:
        new_char = Character(symbol)

        if self.head is None:
            self.head = new_char
            self.tail = new_char
        elif self.cursor is None:
            new_char.next_character = self.head
            self.head.prev_character = new_char
            self.head = new_char
        elif self.cursor is self.tail:
            new_char.prev_character = self.tail
            self.tail.next_character = new_char
            self.tail = new_char
        else:
            right_neighbor = self.cursor.next_character
            new_char.prev_character = self.cursor
            new_char.next_character = right_neighbor
            self.cursor.next_character = new_char
            if right_neighbor:
                right_neighbor.prev_character = new_char

        self.cursor = new_char
        self.length += 1

    def delete_character(self) -> str | None:
        if self.cursor is None:
            return None

        deleted_symbol = self.cursor.symbol
        left_neighbor = self.cursor.prev_character
        right_neighbor = self.cursor.next_character

        if left_neighbor:
            left_neighbor.next_character = right_neighbor
        else:
            self.head = right_neighbor

        if right_neighbor:
            right_neighbor.prev_character = left_neighbor
        else:
            self.tail = left_neighbor

        self.cursor = left_neighbor
        self.length -= 1
        return deleted_symbol

    def move_cursor_left(self) -> bool:
        if self.cursor is None:
            return False
        self.cursor = self.cursor.prev_character
        return True

    def move_cursor_right(self) -> bool:
        if self.cursor is self.tail:
            return False
        if self.cursor is None:
            self.cursor = self.head
        else:
            self.cursor = self.cursor.next_character
        return True

    def move_cursor_to_start(self) -> None:
        self.cursor = None

    def move_cursor_to_end(self) -> None:
        self.cursor = self.tail

    def get_full_text(self) -> str:
        chars: list[str] = []
        current = self.head
        while current:
            chars.append(current.symbol)
            current = current.next_character
        return "".join(chars)

    def get_cursor_index(self) -> int:
        if self.cursor is None:
            return 0
        index = 0
        current = self.head
        while current and current is not self.cursor:
            index += 1
            current = current.next_character
        return index + 1

    def get_state(self) -> dict:
        return {
            "text": self.get_full_text(),
            "cursor_index": self.get_cursor_index(),
            "length": self.length,
        }

    def get_nodes(self) -> list[dict]:
        nodes: list[dict] = []
        current = self.head
        idx = 0
        cursor_idx = self.get_cursor_index()
        while current:
            nodes.append(
                {
                    "symbol": current.symbol,
                    "index": idx,
                    "is_cursor_left": idx + 1 == cursor_idx,
                }
            )
            current = current.next_character
            idx += 1
        return nodes
