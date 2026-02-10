import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function ChatPage() {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Chat</CardTitle>
          <CardDescription>Communicate with contractors</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Chat functionality coming soon...</p>
        </CardContent>
      </Card>
    </div>
  );
}
