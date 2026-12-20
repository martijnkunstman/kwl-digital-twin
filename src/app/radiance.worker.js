import { computeRadianceVolume } from './radianceCompute.js'

self.onmessage = ({ data }) => {
 const half = computeRadianceVolume(data)
 self.postMessage(half, [half.buffer])
}
