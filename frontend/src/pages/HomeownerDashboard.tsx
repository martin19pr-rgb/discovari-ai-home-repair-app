import { useState, useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MapPin,
  Star,
  Phone,
  Mail,
  Search,
  ArrowRight,
} from "lucide-react";

// Mock contractor data - replace with API call
const MOCK_CONTRACTORS = [
  {
    id: 1,
    name: "John's Plumbing",
    type: "Plumbing",
    location: "Johannesburg",
    rating: 4.8,
    reviews: 52,
    experience: 8,
    bio: "Professional plumbing services with 8 years of experience",
    verified: true,
    phone: "+27 123 456 7890",
    email: "john@plumbing.com",
  },
  {
    id: 2,
    name: "Jaime's Electrical",
    type: "Electrical",
    location: "Pretoria",
    rating: 4.9,
    reviews: 38,
    experience: 6,
    bio: "Licensed electrician specializing in residential work",
    verified: true,
    phone: "+27 234 567 8901",
    email: "sarah@electrical.com",
  },
  {
    id: 3,
    name: "Mike's Carpentry",
    type: "Carpentry",
    location: "Cape Town",
    rating: 4.7,
    reviews: 45,
    experience: 10,
    bio: "Custom carpentry and furniture solutions",
    verified: true,
    phone: "+27 345 678 9012",
    email: "mike@carpentry.com",
  },
  {
    id: 4,
    name: "Roof Specialists",
    type: "Roofing",
    location: "Louis Trichardt",
    rating: 4.6,
    reviews: 28,
    experience: 12,
    bio: "Expert roofing repairs and installations",
    verified: true,
    phone: "+27 456 789 0123",
    email: "info@roofspecialists.com",
  },
];

const HomeownerDashboard = () => {
  const authResult = useAuth() as { isSignedIn: boolean; user?: { id: string; fullName?: string } };
  const { isSignedIn, user } = authResult;
  const navigate = useNavigate();
  const { toast } = useToast();
  const [contractors, setContractors] = useState(MOCK_CONTRACTORS);
  const [filteredContractors, setFilteredContractors] =
    useState(MOCK_CONTRACTORS);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterLocation, setFilterLocation] = useState("");

  // Get unique contractor types and locations
  const contractorTypes = [...new Set(contractors.map((c) => c.type))];
  const locations = [...new Set(contractors.map((c) => c.location))];

  // Filter contractors
  useEffect(() => {
    let filtered = contractors;

    if (searchTerm) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.bio.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (filterType) {
      filtered = filtered.filter((c) => c.type === filterType);
    }

    if (filterLocation) {
      filtered = filtered.filter((c) => c.location === filterLocation);
    }

    setFilteredContractors(filtered);
  }, [searchTerm, filterType, filterLocation, contractors]);

  const handleContactContractor = (contractorId: number) => {
    toast({
      title: "Contact initiated",
      description: "Opening contact options for this contractor...",
    });
    // TODO: Redirect to messages or booking page
  };

  const handleBookContractor = (contractorId: number) => {
    // Redirect to booking/report page with contractor ID
    navigate(`/report?contractorId=${contractorId}`);
  };

  if (!isSignedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="mb-4 text-lg">Please sign in to view contractors</p>
          <Button onClick={() => navigate("/")}>Go to Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="px-4 py-6 lg:px-8">
          <h1 className="text-2xl font-bold">Find a Contractor</h1>
          <p className="text-sm text-muted-foreground">
            Browse verified contractors in your area
          </p>
        </div>
      </header>

      <main className="px-4 py-8 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Search and Filters */}
          <Card className="mb-8">
            <CardContent className="pt-6">
              <div className="space-y-4">
                {/* Search Input */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search contractors by name or service..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Filter Row */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium">Service Type</label>
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="All types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All types</SelectItem>
                        {contractorTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Location</label>
                    <Select
                      value={filterLocation}
                      onValueChange={setFilterLocation}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="All locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All locations</SelectItem>
                        {locations.map((location) => (
                          <SelectItem key={location} value={location}>
                            {location}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contractors Grid */}
          {filteredContractors.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredContractors.map((contractor) => (
                <Card
                  key={contractor.id}
                  className="flex flex-col overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <CardTitle className="text-lg">
                          {contractor.name}
                        </CardTitle>
                        <div className="flex items-center gap-1 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {contractor.type}
                          </Badge>
                        </div>
                      </div>
                      {contractor.verified && (
                        <Badge className="bg-green-600 text-white">
                          Verified
                        </Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-4">
                    {/* Rating */}
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < Math.floor(contractor.rating)
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-muted-foreground"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-semibold">
                        {contractor.rating}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        ({contractor.reviews} reviews)
                      </span>
                    </div>

                    {/* Location */}
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{contractor.location}</span>
                    </div>

                    {/* Experience */}
                    <div className="text-sm">
                      <span className="font-medium">
                        {contractor.experience}+ years
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        of experience
                      </span>
                    </div>

                    {/* Bio */}
                    <p className="text-sm text-muted-foreground">
                      {contractor.bio}
                    </p>

                    {/* Contact Info */}
                    <div className="space-y-2 pt-2 border-t border-border/50">
                      <a
                        href={`tel:${contractor.phone}`}
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <Phone className="h-4 w-4" />
                        {contractor.phone}
                      </a>
                      <a
                        href={`mailto:${contractor.email}`}
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <Mail className="h-4 w-4" />
                        {contractor.email}
                      </a>
                    </div>
                  </CardContent>

                  {/* Action Buttons */}
                  <div className="flex gap-2 border-t border-border/50 p-4">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleContactContractor(contractor.id)}
                    >
                      Contact
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => handleBookContractor(contractor.id)}
                    >
                      Book Now
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center p-12">
              <CardContent>
                <p className="text-lg font-medium mb-2">No contractors found</p>
                <p className="text-muted-foreground">
                  Try adjusting your search or filter criteria
                </p>
              </CardContent>
            </Card>
          )}

          {/* Results Summary */}
          <div className="mt-8 text-center text-sm text-muted-foreground">
            Showing {filteredContractors.length} of {contractors.length}{" "}
            contractors
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomeownerDashboard;
