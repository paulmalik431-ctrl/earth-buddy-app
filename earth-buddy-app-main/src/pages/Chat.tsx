import { useState, useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Megaphone, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface Message {
  id: string;
  text: string;
  sender: "user" | "moderator" | "system";
  timestamp: Date;
}

const Chat = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [userName, setUserName] = useState("");

  useEffect(() => {
    checkAuth();
    loadAnnouncements();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("full_name, first_name")
      .eq("id", user.id)
      .maybeSingle();

    if (profileData) {
      setUserName(profileData.full_name || profileData.first_name || "User");
    }
  };

  const loadAnnouncements = () => {
    // Mock announcements - replace with real data
    const announcements: Message[] = [
      {
        id: "1",
        text: "Welcome to Eco App! 🌱 Start mining E-coins by completing your daily session.",
        sender: "system",
        timestamp: new Date(Date.now() - 86400000),
      },
      {
        id: "2",
        text: "New feature: Team referrals now available! Invite friends to earn bonus mining rates.",
        sender: "moderator",
        timestamp: new Date(Date.now() - 43200000),
      },
    ];
    setMessages(announcements);
  };

  const sendMessage = () => {
    if (!inputMessage.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputMessage,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages([...messages, newMessage]);
    setInputMessage("");

    // Simulate moderator response
    setTimeout(() => {
      const response: Message = {
        id: (Date.now() + 1).toString(),
        text: "Thank you for your message! Our support team will respond shortly.",
        sender: "moderator",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, response]);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#012E1A] to-[#001109] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
            Chat & Support
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Announcements Section */}
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Megaphone className="w-5 h-5 text-primary" />
              Announcements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {messages
              .filter((m) => m.sender === "system" || m.sender === "moderator")
              .slice(-2)
              .map((msg) => (
                <div
                  key={msg.id}
                  className="bg-primary/5 rounded-lg p-3 border border-primary/20"
                >
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-foreground leading-relaxed">
                        {msg.text}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {msg.timestamp.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>

        {/* Chat Section */}
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageCircle className="w-5 h-5 text-primary" />
              Support Chat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Messages */}
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {messages
                .filter((m) => m.sender !== "system")
                .map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        msg.sender === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/20 text-foreground border border-border"
                      }`}
                    >
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                      <p
                        className={`text-xs mt-1 ${
                          msg.sender === "user"
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground"
                        }`}
                      >
                        {msg.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
            </div>

            {/* Input */}
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <Input
                placeholder="Type your message..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                className="flex-1"
              />
              <Button
                size="icon"
                onClick={sendMessage}
                disabled={!inputMessage.trim()}
                className="flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center pt-2">
              Our support team typically responds within 24 hours
            </p>
          </CardContent>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default Chat;
