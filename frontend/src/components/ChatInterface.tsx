import { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Card, CardContent } from './ui/card';
import { Separator } from './ui/separator';
import { Phone, Mail, MapPin, Clock, CheckCircle, Star, Calendar, DollarSign } from 'lucide-react';

type User = {
  id: string;
  name: string;
  type: 'property_owner' | 'contractor';
  avatar?: string;
  rating?: number;
  specialties?: string[];
  location?: string;
  responseTime?: string;
};

type Message = {
  id: string;
  text: string;
  sender: User;
  timestamp: Date;
  type: 'text' | 'quote' | 'appointment' | 'image';
  metadata?: {
    amount?: number;
    date?: string;
    time?: string;
    imageUrl?: string;
    duration?: string;
  };
};

type BookingStatus = 'requested' | 'quoted' | 'accepted' | 'scheduled' | 'completed';

export function ChatInterface() {
  // Sample users for simulation
  const [currentUser] = useState<User>({
    id: 'owner1',
    name: 'Sarah Johnson',
    type: 'property_owner',
    avatar: 'SJ'
  });

  const [contractor] = useState<User>({
    id: 'contractor1',
    name: 'Mike Wilson',
    type: 'contractor',
    avatar: 'MW',
    rating: 4.8,
    specialties: ['Plumbing', 'Pipe Repair', 'Emergency Services'],
    location: 'Louis Trichardt, Limpopo',
    responseTime: '< 1 hour'
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hi Mike! I have a leaking pipe under my kitchen sink that needs urgent attention. Can you help?',
      sender: currentUser,
      timestamp: new Date(Date.now() - 3600000),
      type: 'text'
    },
    {
      id: '2',
      text: 'Hi Sarah! Yes, I can definitely help with that. Leaking pipes are one of my specialties. Can you describe the issue a bit more? Is it a constant drip or major leak?',
      sender: contractor,
      timestamp: new Date(Date.now() - 3000000),
      type: 'text'
    },
    {
      id: '3',
      text: 'It\'s a steady drip, maybe 1 drop per second. I\'ve put a bucket under it, but I\'m worried about water damage. The pipe is under the sink, connecting to the drain.',
      sender: currentUser,
      timestamp: new Date(Date.now() - 2400000),
      type: 'text'
    },
    {
      id: '4',
      text: 'That sounds like a drain pipe issue, which is usually a straightforward fix. Based on your description, I\'d estimate it would take about 1-2 hours to repair. I can come today between 2-4 PM if that works for you?',
      sender: contractor,
      timestamp: new Date(Date.now() - 1800000),
      type: 'text'
    },
    {
      id: '5',
      text: 'That would be perfect! What would be the estimated cost?',
      sender: currentUser,
      timestamp: new Date(Date.now() - 1200000),
      type: 'text'
    },
    {
      id: '6',
      text: 'For a drain pipe repair like this, it would typically be R850-1200 including parts and labor, depending on what exactly needs to be replaced. I\'ll give you an exact quote after inspecting it.',
      sender: contractor,
      timestamp: new Date(Date.now() - 600000),
      type: 'quote',
      metadata: { amount: 1200, duration: '1-2 hours' }
    }
  ]);

  const [inputValue, setInputValue] = useState('');
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>('quoted');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: currentUser,
      timestamp: new Date(),
      type: 'text'
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');

    // Simulate contractor typing and response
    setIsTyping(true);
    
    setTimeout(() => {
      setIsTyping(false);
      
      // Generate contextual contractor response
      const contractorResponse = generateContractorResponse(inputValue, bookingStatus);
      setMessages(prev => [...prev, contractorResponse]);
      
      // Update booking status based on conversation
      updateBookingStatus(inputValue);
    }, 1500 + Math.random() * 1500);
  };

  const generateContractorResponse = (userMessage: string, currentStatus: BookingStatus): Message => {
    const lowerMessage = userMessage.toLowerCase();
    
    // Contextual responses based on message content and booking status
    if (lowerMessage.includes('accept') || lowerMessage.includes('sounds good') || lowerMessage.includes('perfect')) {
      if (currentStatus === 'quoted') {
        setBookingStatus('accepted');
        return {
          id: (Date.now() + 1).toString(),
          text: 'Great! I\'ll reserve the 2-4 PM slot for you today. My address is 123 Main Street, Louis Trichardt. I\'ll call you 30 minutes before arrival.',
          sender: contractor,
          timestamp: new Date(),
          type: 'appointment',
          metadata: { date: 'Today', time: '2-4 PM' }
        };
      }
    }
    
    if (lowerMessage.includes('thank') || lowerMessage.includes('appreciate')) {
      return {
        id: (Date.now() + 1).toString(),
        text: 'You\'re welcome! I\'ll take good care of your plumbing issue. See you this afternoon!',
        sender: contractor,
        timestamp: new Date(),
        type: 'text'
      };
    }
    
    if (lowerMessage.includes('address') || lowerMessage.includes('where')) {
      return {
        id: (Date.now() + 1).toString(),
        text: 'I\'m located in Louis Trichardt, Limpopo. What\'s your address? I\'ll add it to my schedule and calculate the exact travel time.',
        sender: contractor,
        timestamp: new Date(),
        type: 'text'
      };
    }
    
    if (lowerMessage.includes('emergency') || lowerMessage.includes('urgent')) {
      return {
        id: (Date.now() + 1).toString(),
        text: 'I understand this is urgent. I can actually come earlier if needed - I have a cancellation at 11 AM. Would that work better for you?',
        sender: contractor,
        timestamp: new Date(),
        type: 'text'
      };
    }
    
    // Default responses
    const defaultResponses = [
      'That sounds manageable. I have the right tools and parts for most drain pipe issues.',
      'I\'ve been doing plumbing work for over 10 years in this area, so I know exactly what to look for.',
      'Based on your description, I\'m confident we can get this fixed quickly and properly.',
      'Is there anything else you\'ve noticed about the issue? Any unusual sounds or smells?'
    ];
    
    return {
      id: (Date.now() + 1).toString(),
      text: defaultResponses[Math.floor(Math.random() * defaultResponses.length)],
      sender: contractor,
      timestamp: new Date(),
      type: 'text'
    };
  };

  const updateBookingStatus = (userMessage: string) => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('accept') || lowerMessage.includes('confirm')) {
      if (bookingStatus === 'quoted') {
        setBookingStatus('accepted');
      }
    }
    
    if (lowerMessage.includes('schedule') || lowerMessage.includes('appointment')) {
      if (bookingStatus === 'accepted') {
        setBookingStatus('scheduled');
      }
    }
  };

  const simulateQuickActions = (action: string) => {
    let quickMessage = '';
    
    switch (action) {
      case 'accept_quote':
        quickMessage = 'That sounds reasonable. Please book the 2-4 PM slot for today.';
        break;
      case 'request_earlier':
        quickMessage = 'Is there any chance you could come earlier? This is quite urgent.';
        break;
      case 'ask_experience':
        quickMessage = 'How long have you been doing plumbing work? Are you licensed?';
        break;
      case 'confirm_address':
        quickMessage = 'What\'s your address so I can add it to my GPS?';
        break;
      default:
        quickMessage = action;
    }
    
    setInputValue(quickMessage);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-[700px] border rounded-lg overflow-hidden">
      {/* Header with Contractor Info */}
      <div className="bg-primary text-primary-foreground p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback>{contractor.avatar}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-lg font-semibold">{contractor.name}</h2>
              <div className="flex items-center gap-2 text-sm opacity-90">
                <Star className="h-3 w-3 fill-current" />
                <span>{contractor.rating}</span>
                <span>•</span>
                <span>{contractor.responseTime}</span>
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            {contractor.specialties?.[0]}
          </Badge>
        </div>
        
        {/* Booking Status */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 bg-white/20 rounded-full p-1">
            <div 
              className="bg-white rounded-full h-2 transition-all duration-300"
              style={{ 
                width: bookingStatus === 'requested' ? '20%' : 
                       bookingStatus === 'quoted' ? '40%' :
                       bookingStatus === 'accepted' ? '60%' :
                       bookingStatus === 'scheduled' ? '80%' : '100%'
              }}
            />
          </div>
          <span className="text-xs font-medium capitalize">
            {bookingStatus.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Contractor Info Card */}
      <div className="bg-muted/30 border-b p-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span>{contractor.location}</span>
            </div>
            <div className="flex items-center gap-1">
              <Phone className="h-3 w-3" />
              <span>072 123 4567</span>
            </div>
          </div>
          <div className="flex gap-1">
            {contractor.specialties?.slice(0, 2).map((specialty, index) => (
              <Badge key={index} variant="outline" className="text-xs">
                {specialty}
              </Badge>
            ))}
          </div>
        </div>
      </div>
      
      <ScrollArea className="flex-1 p-4 space-y-4">
        {messages.map((message) => (
          <div 
            key={message.id} 
            className={`flex ${message.sender.type === 'property_owner' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[80%] ${message.sender.type === 'property_owner' ? 'order-2' : 'order-1'}`}>
              {/* Sender Avatar */}
              {message.sender.type === 'contractor' && (
                <div className="flex items-center gap-2 mb-1">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-xs">{message.sender.avatar}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-medium text-muted-foreground">{message.sender.name}</span>
                </div>
              )}
              
              {/* Message Content */}
              <div 
                className={`p-3 rounded-lg ${
                  message.sender.type === 'property_owner' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted'
                }`}
              >
                {/* Quote Message */}
                {message.type === 'quote' && message.metadata && (
                  <Card className="mb-2 bg-white/10 border-white/20">
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Estimated Quote</span>
                        <DollarSign className="h-4 w-4" />
                      </div>
                      <div className="mt-1">
                        <div className="text-lg font-bold">R{message.metadata.amount}</div>
                        <div className="text-xs opacity-80">
                          Duration: {message.metadata.duration}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {/* Appointment Message */}
                {message.type === 'appointment' && message.metadata && (
                  <Card className="mb-2 bg-white/10 border-white/20">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-4 w-4" />
                        <span className="text-sm font-medium">Appointment Scheduled</span>
                      </div>
                      <div className="text-sm">
                        <div>{message.metadata.date}</div>
                        <div>{message.metadata.time}</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {/* Text Message */}
                <p>{message.text}</p>
                
                {/* Timestamp */}
                <p className="text-xs opacity-70 mt-1">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {message.sender.type === 'contractor' && (
                    <CheckCircle className="inline h-3 w-3 ml-1" />
                  )}
                </p>
              </div>
            </div>
          </div>
        ))}
        
        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-muted p-3 rounded-lg">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </ScrollArea>

      {/* Quick Actions */}
      <div className="border-t p-3">
        <div className="flex gap-2 mb-3 overflow-x-auto">
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => simulateQuickActions('accept_quote')}
            disabled={bookingStatus !== 'quoted'}
          >
            Accept Quote
          </Button>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => simulateQuickActions('request_earlier')}
          >
            Request Earlier
          </Button>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => simulateQuickActions('ask_experience')}
          >
            Ask Experience
          </Button>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => simulateQuickActions('confirm_address')}
          >
            Confirm Address
          </Button>
        </div>
      </div>

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="border-t p-4 flex gap-2">
        <Input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type your message..."
          className="flex-1"
          disabled={isTyping}
        />
        <Button type="submit" disabled={isTyping}>
          Send
        </Button>
      </form>
    </div>
  );
}
