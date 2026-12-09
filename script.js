
class DragRegistry {
  constructor() {
    this.registry = {};
    this.nextId = 0;
  }

  extractEventFromTouch(evt) {
    return {
      target: evt.target,
      currentTarget: evt.currentTarget,
      clientX: evt.touches[0].clientX,
      clientY: evt.touches[0].clientY,
      pageX: evt.touches[0].pageX,
      pageY: evt.touches[0].pageY
    };
  }

  onDragStart(dragId, evt) {
    const dragEntry = this.registry[dragId];
    if (!dragEntry) {
      return;
    }
    dragEntry.onStart && dragEntry.onStart(evt);
    const target = dragEntry.target;
    target.addEventListener('mousemove', dragEntry.onDragMove);
    target.addEventListener('touchmove', dragEntry.onTouchMove);
    target.addEventListener('mouseup', dragEntry.onDragEnd);
    target.addEventListener('mouseleave', dragEntry.onDragEnd);
    target.addEventListener('touchend', dragEntry.onTouchEnd);
    target.addEventListener('touchcancel', dragEntry.onTouchEnd);
    if (dragEntry.bounds) {
      dragEntry.bounds.addEventListener('mouseleave', dragEntry.onDragEnd);
    }
  }

  onTouchStart(dragId, evt) {
    evt.preventDefault();
    this.onDragStart(dragId, this.extractEventFromTouch(evt));
  }

  onDragMove(dragId, evt) {
    const dragEntry = this.registry[dragId];
    if (!dragEntry) {
      return;
    }
    dragEntry.onDrag && dragEntry.onDrag(evt);
  }

  onTouchMove(dragId, evt) {
    evt.preventDefault();
    this.onDragMove(dragId, this.extractEventFromTouch(evt));
  }

  onDragEnd(dragId, evt) {
    const dragEntry = this.registry[dragId];
    if (!dragEntry) {
      return;
    }
    dragEntry.onEnd && dragEntry.onEnd(evt);
    this.removeEndEvents(dragEntry);
  };

  onTouchEnd(dragId, evt) {
    evt.preventDefault();
    this.onDragEnd(dragId, evt);
  }

  removeEndEvents(dragEntry) {
    var target = dragEntry.target;
    target.removeEventListener('mousemove', dragEntry.onDragMove);
    target.removeEventListener('touchmove', dragEntry.onTouchMove);
    target.removeEventListener('mouseup', dragEntry.onDragEnd);
    target.removeEventListener('mouseleave', dragEntry.onDragEnd);
    target.removeEventListener('touchend', dragEntry.onTouchEnd);
    target.removeEventListener('touchcancel', dragEntry.onTouchEnd);
    if (dragEntry.bounds) {
      dragEntry.bounds.removeEventListener('mouseleave', dragEntry.onDragEnd);
    }
  }

  // Public
  add(target, bounds, onStart, onDrag, onEnd) {
    const dragId = this.nextDragId++;
    const dragEntry = {
      target,
      bounds,
      onStart,
      onDrag,
      onEnd,
      onDragStart: this.onDragStart.bind(this, dragId),
      onTouchStart: this.onTouchStart.bind(this, dragId),
      onDragMove: this.onDragMove.bind(this, dragId),
      onTouchMove: this.onTouchMove.bind(this, dragId),
      onDragEnd: this.onDragEnd.bind(this, dragId),
      onTouchEnd: this.onTouchEnd.bind(this, dragId)
    }
    this.registry[dragId] = dragEntry;
    target.addEventListener('mousedown', dragEntry.onDragStart);
    target.addEventListener('touchstart', dragEntry.onTouchStart);
    return dragId;
  }

  // Public
  remove(dragId) {
    const dragEntry = this.registry[dragId];
    if (!dragEntry) {
      return;
    }
    delete this.registry[dragId];
    const target = dragEntry.target;
    target.removeEventListener('mousedown', dragEntry.onDragStart);
    target.removeEventListener('touchstart', dragEntry.onTouchStart);
    this.removeEndEvents(dragEntry);
  }
}

const rf = {
  dragRegistry: new DragRegistry()
}

const addActiveClass = (evt) => {
  evt.currentTarget.classList.add('is-pressed');
}
const removeActiveClass = (evt) => {
  evt.currentTarget.classList.remove('is-pressed')
};


class AlbersPlate {
  constructor(name) {
    this.name = name;
    this.currentDrag = null;
    this.dragRegisters = [];
    this.dragPosition = [0, 0];
    this.scale = 1;
    this.startPosition = [0, 0];
    this.onLoaded = () => {
      this.processPlate();
    };
  }

  load(imageElement) {
    this.image = imageElement;
    imageElement.addEventListener('load', this.onLoaded);
    imageElement.data = 'svg/' + this.name + '.svg'
  }

  stop() {
    if (this.image) {
      this.image.removeEventListener('load', this.onLoaded);
      this.image = null;
    }
    while (this.dragRegisters.length > 0) {
      rf.dragRegistry.remove(this.dragRegisters.pop());
    }
    this.endDrag();
  }

  processPlate() {
    if (!this.image) {
      return;
    }
    const content = this.image.contentDocument;
    const plate = content.children[0];
    const link = content.createElementNS("http://www.w3.org/1999/xhtml", "link");
    link.setAttribute("href", "styles.css");
    link.setAttribute("type", "text/css");
    link.setAttribute("rel", "stylesheet");
    plate.appendChild(link);
    requestAnimationFrame(() => {
      // Wait for content to be laid out..
      this.scale = plate.viewBox.baseVal.height / (1.0 * plate.height.baseVal.value);
    });
    const movable = content.getElementsByClassName('movable');
    for (var i = 0; i < movable.length; i++) {
      rf.dragRegistry.add(movable[i], plate, this.startDrag.bind(this), this.drag.bind(this), this.endDrag.bind(this));
    }
    const hide = content.getElementsByClassName('hide');
    for (const el of hide) {
      el.addEventListener('mousedown', addActiveClass);
      el.addEventListener('mouseup', removeActiveClass);
      el.addEventListener('mouseleave', removeActiveClass);
    }
  }

  startDrag(evt) {
    this.endDrag();
    this.currentDrag = evt.currentTarget;
    const transform = this.currentDrag.style.transform.match('(-?[\\d\\.]+)px,\\s*(-?[\\d\\.]+)px') || [0, 0, 0];
    this.dragPosition = [Number(transform[1]), Number(transform[2])];
    this.startPosition = [evt.pageX, evt.pageY];
  }

  drag(evt) {
    const x = this.dragPosition[0] + this.scale * (evt.pageX - this.startPosition[0]);
    const y = this.dragPosition[1] + this.scale * (evt.pageY - this.startPosition[1]);
    this.currentDrag.style.transform = `translate(${x}px, ${y}px)`;
  }

  endDrag() {
    if (!this.currentDrag) {
      return;
    }
    this.currentDrag = null;
  }
}
