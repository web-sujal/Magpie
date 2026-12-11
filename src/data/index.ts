import { MagpieDB } from './db'
import { UndoStack } from './undo'

/** The device database and the session's undo stack. Opened lazily on first use. */
export const db = new MagpieDB()
export const undo = new UndoStack()
