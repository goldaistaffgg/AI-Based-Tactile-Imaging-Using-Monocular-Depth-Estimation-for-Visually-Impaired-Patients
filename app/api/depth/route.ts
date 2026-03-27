import Replicate from "replicate"

export async function POST(request: Request) {
  try {
    const { image } = await request.json()
    
    if (!image) {
      return Response.json({ error: "No image provided" }, { status: 400 })
    }

    const apiToken = process.env.REPLICATE_API_TOKEN
    
    if (!apiToken) {
      return Response.json(
        { error: "REPLICATE_API_TOKEN is not configured" },
        { status: 500 }
      )
    }

    const replicate = new Replicate({
      auth: apiToken,
    })

    // Use Depth Anything V2 model for depth estimation
    const output = await replicate.run(
      "chenxwh/depth-anything-v2:60eb4e1ab53cc09e3c69aff75aa3f295e63f299cd1169d386ab5db66c2d73c47",
      {
        input: {
          image: image,
          encoder: "vitl" // Large model for best quality
        }
      }
    )

    // The output is a URL to the depth map image
    return Response.json({ depthMap: output })
  } catch (error) {
    console.error("Depth estimation error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to process image" },
      { status: 500 }
    )
  }
}
