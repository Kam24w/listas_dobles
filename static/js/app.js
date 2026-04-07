const displayArea = document.getElementById("display-area");
const logList = document.getElementById("log-list");
const diagramSVG = document.getElementById("diagram-svg");
const statLen = document.getElementById("stat-len");
const statCur = document.getElementById("stat-cur");

const NODE_W = 52;
const NODE_H = 68;
const GAP = 44;
const START_X = 20;
const Y = 20;
const NS = "http://www.w3.org/2000/svg";

const actionLabels = {
  insert: (symbol, cursorIdx) =>
    `<span class="op">INSERT</span> caracter <span class="sym">'${formatSymbol(symbol)}'</span> -> posicion ${cursorIdx}`,
  delete: (_symbol, cursorIdx) =>
    `<span class="del op">DELETE</span> caracter en posicion ${cursorIdx + 1}`,
  move_left: (_symbol, cursorIdx) =>
    `<span class="nav op">MOVE</span> cursor izquierda -> posicion ${cursorIdx}`,
  move_right: (_symbol, cursorIdx) =>
    `<span class="nav op">MOVE</span> cursor derecha -> posicion ${cursorIdx}`,
  move_start: () => `<span class="nav op">JUMP</span> cursor al inicio -> posicion 0`,
  move_end: (_symbol, cursorIdx) =>
    `<span class="nav op">JUMP</span> cursor al final -> posicion ${cursorIdx}`,
  clear: () => `<span class="del op">CLEAR</span> documento vaciado`,
};

setupEvents();
loadState();
displayArea.focus();

function setupEvents() {
  displayArea.addEventListener("keydown", async (event) => {
    event.preventDefault();

    if (event.key === "ArrowLeft") {
      await sendAction("move_left");
      return;
    }
    if (event.key === "ArrowRight") {
      await sendAction("move_right");
      return;
    }
    if (event.key === "Home") {
      await sendAction("move_start");
      return;
    }
    if (event.key === "End") {
      await sendAction("move_end");
      return;
    }
    if (event.key === "Backspace") {
      await sendAction("delete");
      return;
    }
    if (event.key === "Enter") {
      await sendAction("insert", "\n");
      return;
    }
    if (event.key.length === 1) {
      await sendAction("insert", event.key);
    }
  });

  displayArea.addEventListener("click", () => displayArea.focus());

  document.querySelectorAll("button[data-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const action = button.getAttribute("data-action");
      if (action) {
        await sendAction(action);
      }
    });
  });
}

async function sendAction(action, symbol = null) {
  const body = { action };
  if (symbol !== null) {
    body.symbol = symbol;
  }

  const response = await fetch("/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    return;
  }

  const data = await response.json();
  render(data, action, symbol);
}

async function loadState() {
  const response = await fetch("/state");
  if (!response.ok) {
    return;
  }
  const data = await response.json();
  render(data, null, null);
}

function render(data, action, symbol) {
  renderEditor(data.text, data.cursor_index);
  renderDiagram(data.nodes, data.cursor_index);
  renderStats(data.length, data.cursor_index);

  if (action) {
    logOperation(action, symbol, data.cursor_index);
  }
}

function renderEditor(text, cursorIdx) {
  const before = text.slice(0, cursorIdx);
  const after = text.slice(cursorIdx);
  displayArea.innerHTML = `${escapeHtml(before)}<span class="cursor-beam"></span>${escapeHtml(after)}`;
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
}

function renderStats(length, cursorIdx) {
  statLen.textContent = String(length);
  statCur.textContent = String(cursorIdx);
}

function renderDiagram(nodes, cursorIdx) {
  while (diagramSVG.firstChild) {
    diagramSVG.removeChild(diagramSVG.firstChild);
  }

  if (nodes.length === 0) {
    const totalWidth = 200;
    diagramSVG.setAttribute("width", String(totalWidth));
    diagramSVG.appendChild(
      svgText(totalWidth / 2, 55, "Lista vacia - escribe algo", {
        fill: "var(--muted)",
        size: "12",
      }),
    );
    return;
  }

  const nullWidth = 38;
  const totalWidth = START_X + nullWidth + GAP + nodes.length * (NODE_W + GAP) + nullWidth + START_X;
  diagramSVG.setAttribute("width", String(Math.max(totalWidth, 300)));
  diagramSVG.setAttribute("height", "110");

  let currentX = START_X;
  drawNull(currentX, Y, nullWidth);
  const nullRightEdge = currentX + nullWidth;

  currentX += nullWidth + GAP;

  nodes.forEach((node, index) => {
    const nodeX = currentX + index * (NODE_W + GAP);

    const cursorBefore = (index === 0 && cursorIdx === 0) || (index > 0 && cursorIdx === index);
    if (cursorBefore) {
      drawCursorLine(nodeX - GAP / 2, Y, NODE_H);
    }

    drawNode(nodeX, Y, node.symbol, cursorIdx === index + 1);

    if (index === nodes.length - 1 && cursorIdx === nodes.length) {
      drawCursorLine(nodeX + NODE_W + GAP / 2, Y, NODE_H);
    }
  });

  const lastNodeX = currentX + (nodes.length - 1) * (NODE_W + GAP);
  const nullLeftX = lastNodeX + NODE_W + GAP;
  drawNull(nullLeftX, Y, nullWidth);

  drawArrow(nullRightEdge, Y + NODE_H * 0.7, currentX, Y + NODE_H * 0.7, "#5b8cff", false);
  drawArrow(currentX, Y + NODE_H * 0.3, nullRightEdge, Y + NODE_H * 0.3, "var(--muted)", true);

  for (let index = 0; index < nodes.length - 1; index += 1) {
    const fromX = currentX + index * (NODE_W + GAP) + NODE_W;
    const toX = currentX + (index + 1) * (NODE_W + GAP);
    drawArrow(fromX, Y + NODE_H * 0.7, toX, Y + NODE_H * 0.7, "#5b8cff", false);
    drawArrow(toX, Y + NODE_H * 0.3, fromX, Y + NODE_H * 0.3, "var(--muted)", true);
  }

  drawArrow(lastNodeX + NODE_W, Y + NODE_H * 0.7, nullLeftX, Y + NODE_H * 0.7, "#5b8cff", false);
  drawArrow(nullLeftX, Y + NODE_H * 0.3, lastNodeX + NODE_W, Y + NODE_H * 0.3, "var(--muted)", true);
}

function drawNode(x, y, symbol, isActive) {
  const border = isActive ? "#f9a825" : "#2a3045";
  const background = isActive ? "rgba(249, 168, 37, 0.08)" : "var(--card)";

  diagramSVG.appendChild(
    svgEl("rect", {
      x,
      y,
      width: NODE_W,
      height: NODE_H,
      rx: 6,
      fill: background,
      stroke: border,
      "stroke-width": isActive ? "1.5" : "1",
    }),
  );

  diagramSVG.appendChild(
    svgText(x + NODE_W / 2, y + NODE_H / 2, formatSymbolForDiagram(symbol), {
      size: "18",
      fill: isActive ? "#f9a825" : "var(--text)",
      weight: "600",
    }),
  );

  diagramSVG.appendChild(svgText(x + NODE_W / 2, y + 10, "prev", { size: "8", fill: "var(--muted)" }));
  diagramSVG.appendChild(
    svgText(x + NODE_W / 2, y + NODE_H - 4, "next", { size: "8", fill: "var(--muted)" }),
  );
}

function drawNull(x, y, width) {
  diagramSVG.appendChild(
    svgEl("rect", {
      x,
      y: y + 20,
      width,
      height: NODE_H - 40,
      rx: 4,
      fill: "none",
      stroke: "var(--border)",
      "stroke-width": "1",
      "stroke-dasharray": "4 3",
    }),
  );

  diagramSVG.appendChild(svgText(x + width / 2, y + NODE_H / 2, "NULL", { size: "9", fill: "var(--muted)" }));
}

function drawCursorLine(x, y, height) {
  diagramSVG.appendChild(
    svgEl("line", {
      x1: x,
      y1: y,
      x2: x,
      y2: y + height,
      stroke: "#f9a825",
      "stroke-width": "2",
      "stroke-linecap": "round",
    }),
  );

  diagramSVG.appendChild(svgText(x, y - 5, "v", { size: "9", fill: "#f9a825" }));
}

function drawArrow(x1, y1, x2, y2, color, dashed) {
  const markerId = dashed ? "arr-muted" : "arr-blue";
  ensureMarker(markerId, color);

  diagramSVG.appendChild(
    svgEl("line", {
      x1,
      y1,
      x2,
      y2,
      stroke: color,
      "stroke-width": "1.2",
      "stroke-dasharray": dashed ? "3 2" : "none",
      "marker-end": `url(#${markerId})`,
    }),
  );
}

const markers = {};

function ensureMarker(id, color) {
  if (markers[id]) {
    return;
  }

  markers[id] = true;
  let defs = diagramSVG.querySelector("defs");
  if (!defs) {
    defs = svgEl("defs", {});
    diagramSVG.prepend(defs);
  }

  const marker = svgEl("marker", {
    id,
    viewBox: "0 0 10 10",
    refX: "8",
    refY: "5",
    markerWidth: "6",
    markerHeight: "6",
    orient: "auto-start-reverse",
  });

  marker.appendChild(
    svgEl("path", {
      d: "M2 1L8 5L2 9",
      fill: "none",
      stroke: color,
      "stroke-width": "1.5",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  );

  defs.appendChild(marker);
}

function svgEl(tag, attributes) {
  const element = document.createElementNS(NS, tag);
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, String(value));
  });
  return element;
}

function svgText(x, y, content, options = {}) {
  const text = document.createElementNS(NS, "text");
  text.setAttribute("x", String(x));
  text.setAttribute("y", String(y));
  text.setAttribute("text-anchor", options.anchor || "middle");
  text.setAttribute("font-size", options.size || "11");
  text.setAttribute("font-family", "'JetBrains Mono', monospace");
  text.setAttribute("fill", options.fill || "var(--muted)");
  text.setAttribute("font-weight", options.weight || "400");
  text.textContent = content;
  return text;
}

function logOperation(action, symbol, cursorIdx) {
  const item = document.createElement("li");
  const time = new Date().toLocaleTimeString("es-CO", { hour12: false });
  const labelBuilder = actionLabels[action];
  const message = labelBuilder ? labelBuilder(symbol, cursorIdx) : action;
  item.innerHTML = `<span style="color:var(--muted);margin-right:8px">${time}</span>${message}`;

  logList.prepend(item);
  if (logList.children.length > 40) {
    logList.lastChild.remove();
  }
}

function formatSymbol(symbol) {
  if (symbol === "\n") {
    return "ENTER";
  }
  if (symbol === " ") {
    return "ESPACIO";
  }
  return symbol ?? "";
}

function formatSymbolForDiagram(symbol) {
  if (symbol === "\n") {
    return "<-";
  }
  if (symbol === " ") {
    return ".";
  }
  return symbol;
}
