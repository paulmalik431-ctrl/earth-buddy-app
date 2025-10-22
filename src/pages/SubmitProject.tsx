import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Upload, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const SubmitProject = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    projectName: "",
    location: "",
    projectType: "",
    description: "",
    impactMetrics: "",
    timeline: "",
    fundingAmount: "",
    contactEmail: "",
    organizationName: "",
    certifications: ""
  });

  useEffect(() => {
    // SEO
    document.title = "Submit Your Climate Project | Eco App";
    const desc = "Submit your verified climate project for community funding. Get support for renewable energy, reforestation, and conservation initiatives.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', desc);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${window.location.origin}/submit-project`);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Project submission received! We'll review your application and get back to you within 7 business days.");
    
    // Reset form
    setFormData({
      projectName: "",
      location: "",
      projectType: "",
      description: "",
      impactMetrics: "",
      timeline: "",
      fundingAmount: "",
      contactEmail: "",
      organizationName: "",
      certifications: ""
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/home')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          
          <div className="text-center">
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Submit Your Climate Project
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Get your verified climate project funded by our community
            </p>
          </div>
        </div>

        {/* Process Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">📋</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">1. Submit Application</h3>
            <p className="text-sm text-muted-foreground">
              Fill out the detailed project information form
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">✅</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">2. Verification Review</h3>
            <p className="text-sm text-muted-foreground">
              Our team reviews your certifications and impact claims
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🚀</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">3. Go Live</h3>
            <p className="text-sm text-muted-foreground">
              Approved projects get listed for community funding
            </p>
          </div>
        </div>

        {/* Application Form */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl">Project Application Form</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="projectName">Project Name *</Label>
                  <Input
                    id="projectName"
                    value={formData.projectName}
                    onChange={(e) => handleInputChange('projectName', e.target.value)}
                    placeholder="Amazon Rainforest Conservation"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    placeholder="Brazil, South America"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="projectType">Project Type *</Label>
                  <Select value={formData.projectType} onValueChange={(value) => handleInputChange('projectType', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select project type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="reforestation">Reforestation</SelectItem>
                      <SelectItem value="renewable-energy">Renewable Energy</SelectItem>
                      <SelectItem value="marine-conservation">Marine Conservation</SelectItem>
                      <SelectItem value="restoration">Restoration</SelectItem>
                      <SelectItem value="conservation">Conservation</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fundingAmount">Funding Needed (USD) *</Label>
                  <Input
                    id="fundingAmount"
                    type="number"
                    value={formData.fundingAmount}
                    onChange={(e) => handleInputChange('fundingAmount', e.target.value)}
                    placeholder="100000"
                    required
                  />
                </div>
              </div>

              {/* Organization Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="organizationName">Organization Name *</Label>
                  <Input
                    id="organizationName"
                    value={formData.organizationName}
                    onChange={(e) => handleInputChange('organizationName', e.target.value)}
                    placeholder="Green Future Foundation"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Contact Email *</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                    placeholder="contact@organization.org"
                    required
                  />
                </div>
              </div>

              {/* Project Details */}
              <div className="space-y-2">
                <Label htmlFor="description">Project Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Provide a detailed description of your climate project, including objectives, methodology, and expected outcomes..."
                  rows={4}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="impactMetrics">Impact Metrics *</Label>
                <Textarea
                  id="impactMetrics"
                  value={formData.impactMetrics}
                  onChange={(e) => handleInputChange('impactMetrics', e.target.value)}
                  placeholder="Quantify your project's environmental impact (e.g., '2,500 tons CO2/year sequestered, 10,000 hectares protected')"
                  rows={3}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="timeline">Project Timeline *</Label>
                  <Input
                    id="timeline"
                    value={formData.timeline}
                    onChange={(e) => handleInputChange('timeline', e.target.value)}
                    placeholder="2024-2027"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="certifications">Certifications *</Label>
                  <Input
                    id="certifications"
                    value={formData.certifications}
                    onChange={(e) => handleInputChange('certifications', e.target.value)}
                    placeholder="VCS, Gold Standard, CCBS"
                    required
                  />
                </div>
              </div>

              {/* Requirements Notice */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-blue-900 mb-2">Requirements Checklist</h4>
                      <ul className="text-sm text-blue-800 space-y-1">
                        <li>• Third-party verification from recognized standards (VCS, Gold Standard, etc.)</li>
                        <li>• Measurable environmental impact with verified metrics</li>
                        <li>• Clear community benefit and stakeholder involvement</li>
                        <li>• Transparent financial planning and fund allocation</li>
                        <li>• Legal compliance and proper permits</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Submit Button */}
              <div className="text-center pt-6">
                <Button type="submit" size="lg" className="w-full md:w-auto">
                  <Upload className="w-4 h-4 mr-2" />
                  Submit Project Application
                </Button>
                <p className="text-sm text-muted-foreground mt-4">
                  We'll review your application within 7 business days
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SubmitProject;