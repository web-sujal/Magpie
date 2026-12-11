import { v4 as uuidv4 } from 'uuid'

/** Ids are made on the device, so offline changes can sync later. */
export const newId = () => uuidv4()
