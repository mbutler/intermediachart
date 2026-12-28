import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

function loadApp() {
  const listeners = {};
  const addedObjects = [];
  let inputVal = '';
  const inputHandlers = {};

  function $(selector) {
    if (selector === '#canvas-div') {
      return { width: () => 800 };
    }
    if (selector === '#circleinput') {
      return {
        val(v) {
          if (arguments.length === 0) return inputVal;
          inputVal = v;
          return this;
        },
        on(event, fn) {
          inputHandlers[event] = fn;
          return this;
        },
      };
    }
    return { resize() {} };
  }

  class MockObject {
    constructor(props = {}) {
      Object.assign(this, props);
      this._events = {};
    }
    set(props) {
      Object.assign(this, props);
    }
    on(evt, fn) {
      this._events[evt] = fn;
    }
    toObject() {
      return { ...this };
    }
  }

  const fabric = {
    Canvas: class {
      constructor() {
        this.backgroundColor = '';
      }
      setHeight() {}
      setWidth() {}
      setBackgroundColor(c, cb) {
        this.backgroundColor = c;
        if (cb) cb();
      }
      renderAll() {}
      add(obj) {
        addedObjects.push(obj);
      }
      on(evt, fn) {
        listeners[evt] = fn;
      }
    },
    Circle: class extends MockObject {},
    Text: class extends MockObject {
      constructor(text, props) {
        super({ ...props, text });
      }
    },
    Textbox: class extends MockObject {
      constructor(text, props) {
        super({ ...props, text });
      }
    },
    Path: class extends MockObject {
      constructor(pathStr, props) {
        super({ ...props, pathStr });
      }
    },
    Group: class extends MockObject {
      constructor(objs, props) {
        super({ ...props, objects: objs, scaleX: 1, scaleY: 1 });
      }
    },
  };

  const sandbox = {
    window: { innerHeight: 600 },
    document: { createElement: () => ({ click() {} }), body: { appendChild() {}, removeChild() {} } },
    console: { log() {}, warn() {}, error() {} },
    alert() {},
    $,
    fabric,
    Date,
    Math,
  };

  const mainJs = fs.readFileSync(path.resolve('js/main.js'), 'utf8');
  vm.runInNewContext(mainJs, sandbox);

  return {
    sandbox,
    listeners,
    addedObjects,
    inputHandlers,
    getInput: () => inputVal,
    setInput: (v) => {
      inputVal = v;
    },
  };
}

test('pressing Enter submits a new circle', () => {
  const app = loadApp();
  const initialCount = app.addedObjects.length;
  app.setInput('Poetry');

  let prevented = false;
  app.inputHandlers.keydown({
    key: 'Enter',
    which: 13,
    preventDefault() {
      prevented = true;
    },
  });

  assert.equal(prevented, true);
  assert.equal(app.addedObjects.length, initialCount + 2);
  const circleGroup = app.addedObjects[initialCount];
  assert.equal(circleGroup.label.text, 'Poetry');
});

test('selecting a circle populates input and clearing selection empties input', () => {
  const app = loadApp();
  app.setInput('Fluxus');
  app.sandbox.addCircle();

  const circleGroup = app.addedObjects[app.addedObjects.length - 2];
  app.setInput('');

  app.listeners['selection:created']({ selected: [circleGroup] });
  assert.equal(app.getInput(), 'Fluxus');

  app.listeners['selection:cleared']({});
  assert.equal(app.getInput(), '');
});
