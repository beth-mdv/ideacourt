import { configResponse } from '../server/handlers.js'

export function GET(request) {
  return configResponse(request)
}
