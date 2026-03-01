import React from 'react';
import Navbar from '@/components/Navbar';
import { Card, CardContent } from '@/components/ui/card';
import { Zap, Code, Brain, Palette, Shield } from 'lucide-react';

const team = [
  { name: 'Divakar.V', role: 'Application Developer', icon: Code },
  { name: 'Saran.R', role: 'Machine Learning Developer', icon: Brain },
  { name: 'Selvaganabathi.V', role: 'UI/UX Designer', icon: Palette },
  { name: 'Vediyappan.D', role: 'System Testing & Firebase Integration', icon: Shield },
];

const About: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto max-w-4xl px-4 py-8 space-y-10 sm:py-12 sm:space-y-12">
        {/* Hero */}
        <div className="text-center space-y-4 animate-fade-in">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary animate-pulse-glow">
            <Zap className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            About <span className="text-gradient">STULYZER</span>
          </h1>
          <p className="mx-auto max-w-2xl text-muted-foreground leading-relaxed">
            STULYZER is an AI-powered academic risk intelligence platform designed to predict student performance 
            using offline machine learning. It enables proactive identification of at-risk students through 
            dynamic risk scoring, performance forecasting, and role-based analytics.
          </p>
        </div>

        {/* Features */}
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { title: 'AI-Powered Predictions', desc: 'Machine learning models analyze academic data to forecast student performance and risk levels.' },
            { title: 'Dynamic Risk Scoring', desc: 'Real-time risk assessment from 0-100 with actionable recommendations for intervention.' },
            { title: 'Role-Based Access', desc: 'Secure staff and student portals with granular permissions and data isolation.' },
            { title: 'Automated Provisioning', desc: 'Bulk student account creation from Excel uploads with auto-generated credentials.' },
          ].map((f, i) => (
            <Card key={i} className="glow-card transition-all duration-300 hover:scale-[1.02]">
              <CardContent className="pt-6">
                <h3 className="font-bold mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Team */}
        <div className="space-y-6">
          <h2 className="text-center text-2xl font-bold">Our Team</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {team.map((t, i) => (
              <Card key={i} className="glow-card transition-all duration-300 hover:scale-[1.02]">
                <CardContent className="flex items-center gap-4 pt-6">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl gradient-primary">
                    <t.icon className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-bold">{t.name}</p>
                    <p className="text-sm text-muted-foreground">{t.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          B.Tech Final Year Project • AI-Based Academic Monitoring System
        </p>
      </main>
    </div>
  );
};

export default About;
