import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Star, MapPin, Check } from 'lucide-react';

type Contractor = {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  specialty: string;
  distance: number;
  rate: string;
  image: string;
  available: boolean;
};

export function ContractorSelection() {
  const [selectedContractor, setSelectedContractor] = useState<string | null>(null);
  
  // Mock data - in a real app, this would come from an API
  const contractors: Contractor[] = [
    {
      id: '1',
      name: 'John Handyman',
      rating: 4.8,
      reviews: 124,
      specialty: 'General Repairs',
      distance: 2.5,
      rate: '$75/hr',
      image: '/placeholder-contractor.jpg',
      available: true
    },
    {
      id: '2',
      name: 'Elite Home Services',
      rating: 4.9,
      reviews: 256,
      specialty: 'Plumbing & Electrical',
      distance: 3.1,
      rate: '$90/hr',
      image: '/placeholder-contractor.jpg',
      available: true
    },
    {
      id: '3',
      name: 'Quick Fix Team',
      rating: 4.5,
      reviews: 89,
      specialty: 'Emergency Repairs',
      distance: 1.8,
      rate: '$85/hr',
      image: '/placeholder-contractor.jpg',
      available: false
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Available Contractors</h2>
        <div className="text-sm text-muted-foreground">
          {contractors.filter(c => c.available).length} available now
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {contractors.map((contractor) => (
          <Card 
            key={contractor.id}
            className={`relative overflow-hidden transition-all hover:shadow-md ${
              selectedContractor === contractor.id ? 'ring-2 ring-primary' : ''
            } ${!contractor.available ? 'opacity-70' : ''}`}
            onClick={() => contractor.available && setSelectedContractor(contractor.id)}
          >
            {!contractor.available && (
              <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10">
                <span className="bg-destructive text-destructive-foreground px-3 py-1 rounded-full text-sm font-medium">
                  Not Available
                </span>
              </div>
            )}
            
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{contractor.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{contractor.specialty}</p>
                </div>
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-medium">{contractor.rating}</span>
                  <span className="text-muted-foreground text-sm">({contractor.reviews})</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2 text-sm mb-3">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span>{contractor.distance} miles away</span>
                <span className="text-muted-foreground">•</span>
                <span>{contractor.rate}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <Button 
                  variant={selectedContractor === contractor.id ? 'default' : 'outline'} 
                  size="sm"
                  disabled={!contractor.available}
                >
                  {selectedContractor === contractor.id ? (
                    <>
                      <Check className="w-4 h-4 mr-2" /> Selected
                    </>
                  ) : 'Select'}
                </Button>
                <Button variant="ghost" size="sm" disabled={!contractor.available}>
                  View Profile
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-end mt-6">
        <Button 
          disabled={!selectedContractor}
          className="px-8"
        >
          Continue to Payment
        </Button>
      </div>
    </div>
  );
}
