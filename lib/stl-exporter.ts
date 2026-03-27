import * as THREE from 'three'

/**
 * Exports a Three.js mesh to binary STL format
 */
export function exportToSTL(mesh: THREE.Mesh, filename: string = 'model.stl'): void {
  const geometry = mesh.geometry
  
  if (!geometry.isBufferGeometry) {
    console.error('Geometry must be BufferGeometry')
    return
  }

  // Get geometry attributes
  const positions = geometry.getAttribute('position')
  const indices = geometry.getIndex()

  if (!positions) {
    console.error('Geometry has no position attribute')
    return
  }

  // Calculate number of triangles
  let numTriangles: number
  if (indices) {
    numTriangles = indices.count / 3
  } else {
    numTriangles = positions.count / 3
  }

  // STL binary format:
  // 80 bytes header
  // 4 bytes number of triangles (uint32)
  // For each triangle:
  //   12 bytes normal (3 float32)
  //   36 bytes vertices (9 float32, 3 per vertex)
  //   2 bytes attribute byte count (uint16, usually 0)
  
  const bufferLength = 80 + 4 + numTriangles * 50
  const buffer = new ArrayBuffer(bufferLength)
  const dataView = new DataView(buffer)

  // Write header (80 bytes)
  const header = 'STL exported from 2D to 3D Converter'
  for (let i = 0; i < 80; i++) {
    dataView.setUint8(i, i < header.length ? header.charCodeAt(i) : 0)
  }

  // Write number of triangles
  dataView.setUint32(80, numTriangles, true)

  // Apply mesh world matrix to get correct positions
  const worldMatrix = mesh.matrixWorld
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(worldMatrix)

  // Helper vectors
  const vA = new THREE.Vector3()
  const vB = new THREE.Vector3()
  const vC = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const cb = new THREE.Vector3()
  const ab = new THREE.Vector3()

  let offset = 84

  // Write triangles
  for (let i = 0; i < numTriangles; i++) {
    let ia: number, ib: number, ic: number

    if (indices) {
      ia = indices.getX(i * 3)
      ib = indices.getX(i * 3 + 1)
      ic = indices.getX(i * 3 + 2)
    } else {
      ia = i * 3
      ib = i * 3 + 1
      ic = i * 3 + 2
    }

    // Get vertices
    vA.fromBufferAttribute(positions, ia)
    vB.fromBufferAttribute(positions, ib)
    vC.fromBufferAttribute(positions, ic)

    // Apply world matrix
    vA.applyMatrix4(worldMatrix)
    vB.applyMatrix4(worldMatrix)
    vC.applyMatrix4(worldMatrix)

    // Calculate face normal
    cb.subVectors(vC, vB)
    ab.subVectors(vA, vB)
    normal.crossVectors(cb, ab).normalize()

    // Write normal
    dataView.setFloat32(offset, normal.x, true); offset += 4
    dataView.setFloat32(offset, normal.y, true); offset += 4
    dataView.setFloat32(offset, normal.z, true); offset += 4

    // Write vertex A
    dataView.setFloat32(offset, vA.x, true); offset += 4
    dataView.setFloat32(offset, vA.y, true); offset += 4
    dataView.setFloat32(offset, vA.z, true); offset += 4

    // Write vertex B
    dataView.setFloat32(offset, vB.x, true); offset += 4
    dataView.setFloat32(offset, vB.y, true); offset += 4
    dataView.setFloat32(offset, vB.z, true); offset += 4

    // Write vertex C
    dataView.setFloat32(offset, vC.x, true); offset += 4
    dataView.setFloat32(offset, vC.y, true); offset += 4
    dataView.setFloat32(offset, vC.z, true); offset += 4

    // Write attribute byte count (0)
    dataView.setUint16(offset, 0, true); offset += 2
  }

  // Create blob and download
  const blob = new Blob([buffer], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
}

/**
 * Estimates file size in MB for an STL with given triangle count
 */
export function estimateSTLSize(triangleCount: number): number {
  const bytes = 80 + 4 + triangleCount * 50
  return bytes / (1024 * 1024)
}
