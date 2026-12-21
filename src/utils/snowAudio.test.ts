import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyClickDescriptor } from './snowAudio';

test('classifyClickDescriptor classifies buttons, links, toggles, and ignores non-interactive elements', () => {
  assert.equal(classifyClickDescriptor({ tagName: 'DIV' }), null);
  assert.equal(classifyClickDescriptor({ tagName: 'P' }), null);
  assert.equal(classifyClickDescriptor({ tagName: 'A', hasHref: false }), null);
  assert.equal(classifyClickDescriptor({ tagName: 'BUTTON', disabled: true }), null);

  assert.equal(classifyClickDescriptor({ tagName: 'BUTTON' }), 'soft');
  assert.equal(classifyClickDescriptor({ tagName: 'A', hasHref: true }), 'soft');
  assert.equal(
    classifyClickDescriptor({ tagName: 'BUTTON', hasAriaPressed: true }),
    'toggle'
  );
  assert.equal(
    classifyClickDescriptor({ tagName: 'BUTTON', role: 'radio' }),
    'toggle'
  );
  assert.equal(
    classifyClickDescriptor({ tagName: 'BUTTON', role: 'tab' }),
    'toggle'
  );
  assert.equal(
    classifyClickDescriptor({ tagName: 'BUTTON', isPrimary: true }),
    'primary'
  );
  assert.equal(
    classifyClickDescriptor({ tagName: 'A', hasHref: true, isPrimary: true }),
    'primary'
  );
});
