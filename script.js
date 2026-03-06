const clamp = (x, minVal, maxVal) => Math.min(Math.max(x, minVal), maxVal);

const CIRCLEDEF_SYNTAX = /^(\w+):(\w+)\-(\w+)$/;

class Draggable {
  constructor(el, xProp = "cx", yProp = "cy", svg = null) {
    this.el = el;
    this.xProp = xProp;
    this.yProp = yProp;
    this.svg = el.closest("svg");
    this.subscribers = [];
  }

  init() {
    this.el.addEventListener("pointerup", this.onPointerUp);
    this.el.addEventListener("pointerdown", this.onPointerDown);
    this.el.addEventListener("pointermove", this.onPointerMove);
    return this;
  }

  subscribe(func) {
    this.subscribers.push(func);
    return this;
  }

  dispose() {
    this.el.removeEventListener("pointerup", this.onPointerUp);
    this.el.removeEventListener("pointerdown", this.onPointerDown);
    this.el.removeEventListener("pointermove", this.onPointerMove);
  }

  onPointerDown = (e) => {
    this.dragging = true;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.x0 = +this.el.getAttribute(this.xProp);
    this.y0 = +this.el.getAttribute(this.yProp);
    this.el.setPointerCapture(e.pointerId);
  };

  onPointerMove = (e) => {
    if (!this.dragging) {
      return;
    }
    const deltaX = e.clientX - this.startX;
    const deltaY = e.clientY - this.startY;
    const clientWidth = this.svg.clientWidth;
    const clientHeight = this.svg.clientHeight;
    const viewBoxWidth = this.svg.viewBox.baseVal.width;
    const viewBoxHeight = this.svg.viewBox.baseVal.height;
    const xMin = this.svg.viewBox.baseVal.x;
    const yMin = this.svg.viewBox.baseVal.y;
    const xMax = xMin + viewBoxWidth;
    const yMax = yMin + viewBoxHeight;
    const x1 = clamp(
      this.x0 + (deltaX * viewBoxWidth) / clientWidth,
      xMin,
      xMax
    );
    const y1 = clamp(
      this.y0 + (deltaY * viewBoxHeight) / clientHeight,
      yMin,
      yMax
    );
    this.el.setAttribute(this.xProp, x1);
    this.el.setAttribute(this.yProp, y1);
    for (const subscriber of this.subscribers) {
      if (typeof subscriber === "function") {
        subscriber(this.el);
      }
    }
  };

  onPointerUp = (e) => {
    this.el.releasePointerCapture(e.pointerId);
    this.dragging = false;
  };
}

class GeometryPlayground extends HTMLElement {
  #observables = null;
  self = null;

  constructor() {
    super();
    self = this
  }

  static register() {
    customElements.define("geometry-playground", GeometryPlayground);
  }

  connectedCallback() {
    if (this.#observables === null) {
      this.#initObservables();
    }
  }

  disconnectedCallback() {
    if (this.#observables instanceof Array) {
      for (const ob of this.#observables) {
        ob.dispose();
      }
      this.#observables = null;
    }
  }

  #initObservables() {
    this.#observables = [];
    this.querySelectorAll("[g-draggable]").forEach((el) => {
      this.#observables.push(
        new Draggable(el).subscribe(this.#dragEvent).init()
      );
    });
  }

  #dragEvent = (dragged) => {
    this.querySelectorAll("[g-linedef]").forEach((el) => {
      const linedef = el.getAttribute("g-linedef");
      const pointIds = linedef.split(":");
      if (pointIds[0] === dragged.id) {
        el.setAttribute("x1", dragged.getAttribute("cx"));
        el.setAttribute("y1", dragged.getAttribute("cy"));
      }
      if (pointIds[1] === dragged.id) {
        el.setAttribute("x2", dragged.getAttribute("cx"));
        el.setAttribute("y2", dragged.getAttribute("cy"));
      }
    });

    this.querySelectorAll("[g-circledef]").forEach((el) => {
      
      const circledef = el.getAttribute("g-circledef");
      const svg = el.closest('svg')
      const defs = circledef.split(':')
      if (!defs) {
        return;
      }
      const [p0Id, p1Id] = defs;
      if (p0Id === dragged.id) {
        el.setAttribute("cx", dragged.getAttribute("cx"));
        el.setAttribute("cy", dragged.getAttribute("cy"));
      }
      if (p0Id === dragged.id || p1Id === dragged.id) {
        const p0 = svg.getElementById(p0Id);
        const p1 = svg.getElementById(p1Id);
        if (!p0 || !p1) {
          return;
        }
        const x0 = Number(p0.getAttribute("cx"));
        const y0 = Number(p0.getAttribute("cy"));
        const x1 = Number(p1.getAttribute("cx"));
        const y1 = Number(p1.getAttribute("cy"));
        const len = Math.hypot(x1 - x0, y1 - y0).toFixed(2);
        el.setAttribute("r", len);
      }
    });
  };
}

GeometryPlayground.register();