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

    // Use Depth Anything V3 model for depth estimation (latest version)
    const output = await replicate.run(
      "david20321/depth-anything-v3-metric-large",
      {
        input: {
          image: image,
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
