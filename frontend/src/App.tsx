import { useQuery } from "@tanstack/react-query"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"

function App() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['healthCheck'],
    queryFn: async () => {
      return await apiClient.get('/health')
    }
  })

  return (
    <div className="p-8 flex flex-col items-start gap-4">
      <h1 className="text-2xl font-bold tracking-tight">AI Knowledge Assistant</h1>
      <p className="text-muted-foreground">Tailwind CSS v4 & shadcn/ui machinery installed.</p>
      
      <div className="mt-8 p-4 border rounded-md bg-card text-card-foreground shadow-sm min-w-[300px]">
        <h2 className="text-lg font-semibold mb-2">Backend Connection Test</h2>
        {isLoading && <p className="text-sm text-muted-foreground">Checking backend connection...</p>}
        {isError && <p className="text-sm text-destructive">Failed to connect to backend.</p>}
        {data && (
          <div className="space-y-1">
            <p className="text-sm text-green-600 font-medium">Connection Successful!</p>
            <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-x-auto">
              {JSON.stringify(data, null, 2)}
            </pre>
          </div>
        )}
      </div>

      <Button variant="default" onClick={() => window.location.reload()} className="mt-4">
        Refresh
      </Button>
    </div>
  )
}

export default App
