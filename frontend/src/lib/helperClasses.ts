import type { DiagramElement } from '../types'

/** Drawing shapes and topology helpers: never expected to be bound, listed only when they carry a binding. */
const UNBOUND_CLASSES = new Set<string>([
  'Line',
  'Arc',
  'Polygon',
  'Rectangle',
  'Circle',
  'Arrow',
  'Container',
  'Picture',
  'Road',
  'ConnectorArrow',
  'ConnectorPoint',
  'JunctionPoint',
  'Fork',
  'NonIntersection',
  'CableConnector',
  'CableJoint',
  'TwoTerminalBox',
  'Ground',
  'Chassis',
  'HalfChassis',
])

/** Reports whether el is expected to carry a binding. */
export function expectsBinding(el: DiagramElement): boolean {
  return !UNBOUND_CLASSES.has(el.class)
}

/** Reports whether el is a drawing helper (a junction point, ground, connector, plain shape...): it follows the
 * connection it lies in but never belongs to one, so its function is ignored and cleared by the next hierarchy edit. */
export function isHelper(el: DiagramElement): boolean {
  return !expectsBinding(el)
}
