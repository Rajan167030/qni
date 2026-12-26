'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Mail,
  Users,
  CalendarCheck,
  Search,
  CheckCircle2,
  Download,
  RefreshCw,
  ArrowLeft,
  Eye,
  Sparkles,
  MessageSquare,
  ShieldCheck,
  X,
  Lock,
  LogOut,
  KeyRound,
  Database,
  PenSquare,
  BookOpen,
  Globe,
  Star,
  Trash2,
  Plus,
  Pencil,
  Upload,
  Loader2,
  GraduationCap,
  Send,
  Copy,
  UserPlus,
  ShieldOff,
  Share2,
  Activity,
  Check,
  ExternalLink,
  Filter,
  Clock,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getContacts,
  getJoins,
  getRegistrations,
  getResearchApplications,
  getNewsletterSubscribers,
  deleteNewsletterSubscriber,
  updateContactStatus,
  updateJoinStatus,
  updateRegistrationStatus,
  updateResearchApplicationStatus,
  ContactSubmission,
  JoinSubmission,
  EventRegistration,
  ResearchGrantApplication,
  NewsletterSubscriber,
} from '@/lib/submissions-store';
import { getBlogs, saveBlog, deleteBlog, BlogPost } from '@/lib/blogs-store';
import { getBlogWriters, saveBlogWriter, deleteBlogWriter, BlogWriter } from '@/lib/blog-writers-store';
import {
  RichArticleEditor,
  emptyRichEditorValue,
  richEditorValueFromPost,
  type RichEditorValue,
} from '@/components/blog/rich-article-editor';

const emptyBlogForm = () => ({
  title: '',
  excerpt: '',
  content: '',
  category: 'Quantum Tech',
  coverImage: '',
  authorName: '',
  authorRole: '',
  authorEmail: '',
  readTime: '4 min read',
  status: 'Published' as 'Published' | 'Draft' | 'Archived',
  featured: false,
  tags: '',
});

export default function AdminDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'joins' | 'registrations' | 'research' | 'blogs' | 'newsletter' | 'writer-activity' | 'admin-access'>('overview');
  const [contacts, setContacts] = useState<ContactSubmission[]>([]);
  const [joins, setJoins] = useState<JoinSubmission[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [researchApps, setResearchApps] = useState<ResearchGrantApplication[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [newsletterSubs, setNewsletterSubs] = useState<NewsletterSubscriber[]>([]);
  const [winterSchoolStats, setWinterSchoolStats] = useState<{
    total: number;
    sent: number;
    loaded: boolean;
    error?: string;
  }>({ total: 0, sent: 0, loaded: false });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegistrationEvent, setSelectedRegistrationEvent] = useState('all');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<{ type: 'contact' | 'join' | 'reg' | 'research' | 'blog' | 'newsletter'; data: any } | null>(null);

  // Blog editor state
  const [showBlogEditor, setShowBlogEditor] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogFormData, setBlogFormData] = useState(emptyBlogForm());
  const [blogSaving, setBlogSaving] = useState(false);
  const [blogUploading, setBlogUploading] = useState(false);
  const [blogSaveSuccess, setBlogSaveSuccess] = useState('');
  const [blogRich, setBlogRich] = useState<RichEditorValue>(emptyRichEditorValue());
  const [blogSaveErrors, setBlogSaveErrors] = useState<string[]>([]);

  // Blog writer invite state — admin grants blog access to anyone by email
  const [blogWriters, setBlogWriters] = useState<BlogWriter[]>([]);
  const [showWriterInvite, setShowWriterInvite] = useState(false);
  const [writerForm, setWriterForm] = useState({ name: '', email: '', role: 'Guest Contributor' });
  const [writerInviting, setWriterInviting] = useState(false);
  const [writerInviteResult, setWriterInviteResult] = useState<{ message: string; password?: string } | null>(null);

  // Admin access control state — super admin grants admin access by email
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminUsersLoading, setAdminUsersLoading] = useState(false);
  const [showAdminInvite, setShowAdminInvite] = useState(false);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', role: 'Co-Admin' });
  const [adminInviting, setAdminInviting] = useState(false);
  const [adminInviteResult, setAdminInviteResult] = useState<{ message: string; success: boolean } | null>(null);

  // Dedicated Writer Activity Tracker State (vishruti0129@gmail.com and all writers)
  const [writerActivities, setWriterActivities] = useState<any[]>([]);
  const [writerActivitiesLoading, setWriterActivitiesLoading] = useState(false);
  const [targetWriterInfo, setTargetWriterInfo] = useState<any>(null);
  const [activityFilterWriter, setActivityFilterWriter] = useState<string>('all');
  const [activityFilterAction, setActivityFilterAction] = useState<string>('ALL');
  const [activitySearchQuery, setActivitySearchQuery] = useState('');
  const [inviteSending, setInviteSending] = useState(false);
  const [inviteToast, setInviteToast] = useState<{ message: string; success: boolean } | null>(null);
  const [copiedPass, setCopiedPass] = useState(false);

  const loadWriterActivities = async () => {
    setWriterActivitiesLoading(true);
    try {
      const res = await fetch('/api/admin/writer-activities');
      const data = await res.json();
      if (data.success) {
        setWriterActivities(data.activities || []);
        if (data.targetWriter) {
          setTargetWriterInfo(data.targetWriter);
        }
      }
    } catch (err) {
      console.warn('Error loading writer activities:', err);
    } finally {
      setWriterActivitiesLoading(false);
    }
  };

  const handleResendWriterInvite = async (email = 'vishruti0129@gmail.com') => {
    setInviteSending(true);
    setInviteToast(null);
    try {
      const res = await fetch('/api/admin/writer-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_invite', email }),
      });
      const data = await res.json();
      if (data.success) {
        setInviteToast({ message: data.message, success: true });
        await loadWriterActivities();
        await loadBlogWriters();
      } else {
        setInviteToast({ message: data.message || 'Failed to send invite email.', success: false });
      }
    } catch {
      setInviteToast({ message: 'Error connecting to the server.', success: false });
    } finally {
      setInviteSending(false);
    }
  };

  const loadBlogWriters = async () => {
    setBlogWriters(getBlogWriters());
    try {
      const res = await fetch('/api/blog-writers');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const remote: BlogWriter[] = data.data.map((w: any) => ({
          id: w.id || (w._id ? String(w._id) : `bw-${Date.now()}`),
          name: w.name || '',
          email: w.email || '',
          password: w.password || '',
          role: w.role || 'Guest Contributor',
          invitedAt: w.invitedAt || new Date().toISOString(),
          status: w.status || 'Active',
        }));
        setBlogWriters(remote);
      }
    } catch {
      // API/MongoDB unavailable — keep local list
    }
  };

  const handleInviteWriter = async (e: React.FormEvent) => {
    e.preventDefault();
    setWriterInviting(true);
    setWriterInviteResult(null);
    try {
      const res = await fetch('/api/blog-writers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(writerForm),
      });
      const data = await res.json();
      if (data.success) {
        saveBlogWriter(data.data);
        setWriterInviteResult({
          message: data.emailSent
            ? `Invite sent to ${writerForm.email} — password emailed to them.`
            : `Writer added, but the invite email could not be sent (SMTP not configured). Share this password manually:`,
          password: data.emailSent ? undefined : data.data.password,
        });
        setWriterForm({ name: '', email: '', role: 'Guest Contributor' });
        await loadBlogWriters();
      } else {
        setWriterInviteResult({ message: data.message || 'Failed to send invite.' });
      }
    } catch {
      setWriterInviteResult({ message: 'Error connecting to the server.' });
    } finally {
      setWriterInviting(false);
    }
  };

  const handleRevokeWriter = async (writer: BlogWriter) => {
    if (!confirm(`Revoke blog access for ${writer.name}?`)) return;
    deleteBlogWriter(writer.id);
    await fetch(`/api/blog-writers?email=${encodeURIComponent(writer.email)}`, { method: 'DELETE' }).catch(() => {});
    loadBlogWriters();
  };

  // ── Admin Access Control ──────────────────────────────────────────
  const loadAdminUsers = async () => {
    setAdminUsersLoading(true);
    try {
      const res = await fetch('/api/admin-users');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setAdminUsers(data.data.filter((u: any) => u.status !== 'Revoked'));
      }
    } catch {
      // API unavailable
    } finally {
      setAdminUsersLoading(false);
    }
  };

  const handleInviteAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminInviting(true);
    setAdminInviteResult(null);
    try {
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminForm),
      });
      const data = await res.json();
      if (data.success) {
        setAdminInviteResult({
          success: true,
          message: data.emailSent
            ? `✅ Admin invite sent to ${adminForm.email}. They can click the 1-click link in the email to access the dashboard.`
            : `✅ Admin user added. Email could not be sent (SMTP not configured) — share this login link manually: /api/admin/magic-login?token=${data.magicToken}`,
        });
        setAdminForm({ name: '', email: '', role: 'Co-Admin' });
        setShowAdminInvite(false);
        await loadAdminUsers();
      } else {
        setAdminInviteResult({ success: false, message: data.message || 'Failed to send invite.' });
      }
    } catch {
      setAdminInviteResult({ success: false, message: 'Error connecting to the server.' });
    } finally {
      setAdminInviting(false);
    }
  };

  const handleRevokeAdmin = async (user: any) => {
    if (!confirm(`Revoke admin access for ${user.name} (${user.email})?`)) return;
    await fetch(`/api/admin-users?email=${encodeURIComponent(user.email)}`, { method: 'DELETE' }).catch(() => {});
    await loadAdminUsers();
  };

  const handleResendAdminInvite = async (email: string) => {
    try {
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resend_invite', email }),
      });
      const data = await res.json();
      setAdminInviteResult({ success: data.success, message: data.message || (data.success ? 'Invite resent!' : 'Failed to resend.') });
    } catch {
      setAdminInviteResult({ success: false, message: 'Error connecting to server.' });
    }
  };

  const handleBlogFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBlogUploading(true);
    try {
      const data = new FormData();
      data.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: data,
      });
      const result = await res.json();
      if (result.success && result.url) {
        setBlogFormData((prev) => ({ ...prev, coverImage: result.url }));
      } else {
        alert(result.error || 'Upload failed');
      }
    } catch (err) {
      console.error('Error uploading blog image:', err);
      alert('Failed to upload image. Please try again or use direct URL.');
    } finally {
      setBlogUploading(false);
    }
  };

  // Check persisted login state on mount, or auto-login via a one-click
  // access-token link (/admin?token=...) so the same device stays signed in
  // without re-entering the username/password every visit.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const persisted = localStorage.getItem('qni_admin_authenticated');
    if (persisted === 'true') {
      fetch('/api/admin/session')
        .then((res) => res.json())
        .then((data) => {
          if (data.authenticated) {
            setIsAuthenticated(true);
          } else {
            localStorage.removeItem('qni_admin_authenticated');
          }
        })
        .catch(() => localStorage.removeItem('qni_admin_authenticated'));
      return;
    }

    const urlToken = new URLSearchParams(window.location.search).get('token');
    if (urlToken) {
      fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: urlToken }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setIsAuthenticated(true);
            localStorage.setItem('qni_admin_authenticated', 'true');
            // Remove the token from the visible URL/history once signed in
            window.history.replaceState({}, '', '/admin');
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();

      if (data.success) {
        setIsAuthenticated(true);
        localStorage.setItem('qni_admin_authenticated', 'true');
      } else {
        setLoginError(data.message || 'Invalid admin email/username or password.');
      }
    } catch (err) {
      setLoginError('Error connecting to authentication service.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('qni_admin_authenticated');
  };

  // Load data & poll from store and MongoDB API
  const refreshData = async () => {
    // 1. Load initial local storage data
    const localContacts = getContacts();
    const localJoins = getJoins();
    const localRegs = getRegistrations();
    const localResearch = getResearchApplications();
    const localBlogs = getBlogs();
    const localNewsletter = getNewsletterSubscribers();

    setContacts(localContacts);
    setJoins(localJoins);
    setRegistrations(localRegs);
    setResearchApps(localResearch);
    setBlogs(localBlogs);
    setNewsletterSubs(localNewsletter);

    // 2. Fetch and merge from MongoDB APIs
    try {
      const [resContacts, resJoins, resRegs, resResearch, resBlogs, resNewsletter, resWinterSchool] = await Promise.allSettled([
        fetch('/api/contact').then((r) => r.json()),
        fetch('/api/join').then((r) => r.json()),
        fetch('/api/register').then((r) => r.json()),
        fetch('/api/research').then((r) => r.json()),
        fetch('/api/blogs').then((r) => r.json()),
        fetch('/api/newsletter').then((r) => r.json()),
        fetch('/api/admin/winter-school-applicants').then((r) => r.json()),
      ]);

      // Merge Contacts
      if (resContacts.status === 'fulfilled' && resContacts.value?.success && Array.isArray(resContacts.value?.data)) {
        const remoteContacts = resContacts.value.data.map((c: any) => ({
          id: c._id || c.id || `c-${Date.now()}`,
          name: c.name || 'Anonymous',
          email: c.email || '',
          company: c.company || c.organization || 'N/A',
          inquiryType: c.inquiryType || 'General Inquiry',
          subject: c.subject || 'No Subject',
          message: c.message || '',
          createdAt: c.createdAt || new Date().toISOString(),
          status: c.status || 'New',
        }));

        const mergedContacts = [...localContacts];
        remoteContacts.forEach((rc: ContactSubmission) => {
          if (!mergedContacts.some((lc) => lc.id === rc.id || (lc.email === rc.email && lc.message === rc.message))) {
            mergedContacts.push(rc);
          }
        });
        setContacts(mergedContacts);
      }

      // Merge Joins
      if (resJoins.status === 'fulfilled' && resJoins.value?.success && Array.isArray(resJoins.value?.data)) {
        const remoteJoins = resJoins.value.data.map((j: any) => ({
          id: j._id || j.id || `j-${Date.now()}`,
          fullName: j.fullName || j.name || 'Anonymous',
          email: j.email || '',
          phone: j.phone || '',
          company: j.company || 'N/A',
          position: j.position || 'Student / Engineer',
          expertise: j.expertise || 'general',
          experience: j.experience || 'Beginner',
          country: j.country || 'India',
          message: j.message || '',
          createdAt: j.createdAt || new Date().toISOString(),
          status: j.status || 'Pending',
        }));

        const mergedJoins = [...localJoins];
        remoteJoins.forEach((rj: JoinSubmission) => {
          if (!mergedJoins.some((lj) => lj.id === rj.id || lj.email === rj.email)) {
            mergedJoins.push(rj);
          }
        });
        setJoins(mergedJoins);
      }

      // Merge Registrations
      if (resRegs.status === 'fulfilled' && resRegs.value?.success && Array.isArray(resRegs.value?.data)) {
        const remoteRegs = resRegs.value.data.map((r: any) => ({
          id: r._id || r.id || `r-${Date.now()}`,
          eventId: r.eventId || '1',
          eventTitle: r.eventTitle || 'Quantum Event',
          name: r.name || 'Attendee',
          email: r.email || '',
          phone: r.phone || '',
          organization: r.organization || 'Independent',
          role: r.role || 'Attendee',
          background: r.background || 'Beginner',
          teamName: r.teamName || undefined,
          createdAt: r.createdAt || new Date().toISOString(),
          status: r.status || 'Confirmed',
        }));

        const mergedRegs = [...localRegs];
        remoteRegs.forEach((rr: EventRegistration) => {
          if (!mergedRegs.some((lr) => lr.id === rr.id || (lr.email === rr.email && lr.eventId === rr.eventId))) {
            mergedRegs.push(rr);
          }
        });
        setRegistrations(mergedRegs);
      }

      // Merge Research Grant Applications
      if (resResearch.status === 'fulfilled' && resResearch.value?.success && Array.isArray(resResearch.value?.data)) {
        const remoteResearch = resResearch.value.data.map((r: any) => ({
          id: r._id || r.id || `rg-${Date.now()}`,
          fullName: r.fullName || r.name || 'Scholar',
          email: r.email || '',
          phone: r.phone || '',
          institution: r.institution || 'University',
          programLevel: r.programLevel || 'PhD Scholar',
          researchDomain: r.researchDomain || 'Quantum Algorithms',
          projectTitle: r.projectTitle || 'Research Proposal',
          projectAbstract: r.projectAbstract || '',
          supportTypes: r.supportTypes || [],
          currentPaperStatus: r.currentPaperStatus || 'Work In Progress',
          githubOrArxiv: r.githubOrArxiv || '',
          computeHoursRequested: r.computeHoursRequested || '',
          createdAt: r.createdAt || new Date().toISOString(),
          status: r.status || 'Under Review',
        }));

        const mergedResearch = [...localResearch];
        remoteResearch.forEach((rr: ResearchGrantApplication) => {
          if (!mergedResearch.some((lr) => lr.id === rr.id || (lr.email === rr.email && lr.projectTitle === rr.projectTitle))) {
            mergedResearch.push(rr);
          }
        });
        setResearchApps(mergedResearch);
      }

      // Merge Blogs
      if (resBlogs.status === 'fulfilled' && resBlogs.value?.success && Array.isArray(resBlogs.value?.data)) {
        const remoteBlogs = resBlogs.value.data;
        const mergedBlogs = [...localBlogs];
        remoteBlogs.forEach((rb: BlogPost) => {
          if (!mergedBlogs.some((lb) => lb.id === rb.id || lb.slug === rb.slug)) {
            mergedBlogs.push(rb);
          }
        });
        setBlogs(mergedBlogs);
      }

      // Merge Newsletter Subscribers
      if (resNewsletter.status === 'fulfilled' && resNewsletter.value?.success && Array.isArray(resNewsletter.value?.data)) {
        const remoteSubs = resNewsletter.value.data.map((s: any) => ({
          id: s._id || s.id || `nl-${Date.now()}`,
          email: s.email || '',
          source: s.source || 'Website Footer',
          subscribedAt: s.subscribedAt || s.createdAt || new Date().toISOString(),
          status: s.status || 'Active',
        }));

        const mergedSubs = [...localNewsletter];
        remoteSubs.forEach((rs: NewsletterSubscriber) => {
          if (!mergedSubs.some((ls) => ls.email.toLowerCase() === rs.email.toLowerCase())) {
            mergedSubs.push(rs);
          }
        });
        setNewsletterSubs(mergedSubs);
      }

      // Sync Winter School Applicants count
      if (resWinterSchool.status === 'fulfilled' && resWinterSchool.value?.success && Array.isArray(resWinterSchool.value?.data)) {
        const wsList = resWinterSchool.value.data;
        setWinterSchoolStats({
          total: wsList.length,
          sent: wsList.filter((item: any) => item.emailStatus === 'sent').length,
          loaded: true,
        });
      } else if (resWinterSchool.status === 'fulfilled') {
        setWinterSchoolStats({
          total: 0,
          sent: 0,
          loaded: true,
          error: resWinterSchool.value?.message || 'Unable to load count',
        });
      } else {
        setWinterSchoolStats({
          total: 0,
          sent: 0,
          loaded: true,
          error: 'Unable to reach applicants endpoint',
        });
      }
    } catch (err) {
      console.warn('API sync warning:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshData();
      loadBlogWriters();
      loadWriterActivities();
    }
  }, [isAuthenticated]);

  // Update Status Handlers
  const handleContactStatus = (id: string, status: ContactSubmission['status']) => {
    updateContactStatus(id, status);
    refreshData();
  };

  const handleJoinStatus = async (id: string, status: JoinSubmission['status']) => {
    updateJoinStatus(id, status);
    await fetch('/api/join', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
    refreshData();
  };

  const handleRegStatus = async (id: string, status: EventRegistration['status']) => {
    updateRegistrationStatus(id, status);
    await fetch('/api/register', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
    refreshData();
  };

  const handleResearchStatus = async (id: string, status: ResearchGrantApplication['status']) => {
    updateResearchApplicationStatus(id, status);
    await fetch('/api/research', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
    refreshData();
  };

  const handleBlogToggleStatus = (blog: BlogPost) => {
    const newStatus = blog.status === 'Published' ? 'Draft' : 'Published';
    saveBlog({ ...blog, status: newStatus });
    refreshData();
  };

  const handleBlogToggleFeatured = (blog: BlogPost) => {
    saveBlog({ ...blog, featured: !blog.featured });
    refreshData();
  };

  const handleBlogDelete = (id: string) => {
    if (confirm('Delete this blog post permanently?')) {
      deleteBlog(id);
      refreshData();
      fetch(`/api/blogs?id=${id}`, { method: 'DELETE' }).catch(() => {});
    }
  };

  const handleBlogEdit = (blog: BlogPost) => {
    setEditingBlogId(blog.id);
    setBlogFormData({
      title: blog.title,
      excerpt: blog.excerpt,
      content: blog.content,
      category: blog.category,
      coverImage: blog.coverImage,
      authorName: blog.author.name,
      authorRole: blog.author.role,
      authorEmail: blog.author.email || '',
      readTime: blog.readTime,
      status: blog.status,
      featured: blog.featured ?? false,
      tags: blog.tags.join(', '),
    });
    setBlogRich(richEditorValueFromPost(blog));
    setBlogSaveErrors([]);
    setShowBlogEditor(true);
  };

  const handleBlogCreate = () => {
    setEditingBlogId(null);
    setBlogFormData(emptyBlogForm());
    setBlogRich(emptyRichEditorValue());
    setBlogSaveErrors([]);
    setShowBlogEditor(true);
  };

  const handleBlogSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlogSaving(true);
    setBlogSaveSuccess('');
    const tagsArray = blogFormData.tags.split(',').map(t => t.trim()).filter(Boolean);
    const blogPayload = {
      id: editingBlogId || undefined,
      title: blogFormData.title,
      excerpt: blogFormData.excerpt,
      content: blogRich.content,
      images: blogRich.images,
      references: blogRich.references,
      furtherReading: blogRich.furtherReading,
      coAuthors: blogRich.coAuthors,
      seoTitle: blogRich.seoTitle,
      seoDescription: blogRich.seoDescription,
      category: blogFormData.category,
      coverImage: blogFormData.coverImage || 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=80',
      author: { name: blogFormData.authorName, role: blogFormData.authorRole, email: blogFormData.authorEmail },
      readTime: blogFormData.readTime,
      status: blogFormData.status,
      featured: blogFormData.featured,
      tags: tagsArray,
    };
    try {
      const res = await fetch('/api/blogs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blogPayload),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.success) {
        setBlogSaveErrors(result.errors || [result.message || result.error || 'Unable to save this blog on the server.']);
        setBlogSaving(false);
        return;
      }
      saveBlog(result.data);
    } catch {
      setBlogSaveErrors(['Unable to reach the server. The post was not saved.']);
      setBlogSaving(false);
      return;
    }
    setBlogSaveErrors([]);
    setBlogRich(emptyRichEditorValue());
    refreshData();
    setBlogSaveSuccess(editingBlogId ? 'Blog updated!' : 'Blog created & published!');
    setShowBlogEditor(false);
    setEditingBlogId(null);
    setBlogFormData(emptyBlogForm());
    setBlogSaving(false);
  };

  const handleNewsletterDelete = (id: string) => {
    if (confirm('Delete this subscriber?')) {
      deleteNewsletterSubscriber(id);
      refreshData();
    }
  };

  // Export Data to JSON
  const handleExportData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      contacts,
      joins,
      registrations,
      researchApplications: researchApps,
      newsletterSubscribers: newsletterSubs,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qni_admin_export_${Date.now()}.json`;
    a.click();
  };

  // Export Newsletter Emails as CSV
  const handleExportNewsletterCSV = () => {
    if (newsletterSubs.length === 0) {
      alert('No subscribers to export.');
      return;
    }
    const csvContent = 'data:text/csv;charset=utf-8,' + ['Email,Source,Subscribed Date,Status', ...newsletterSubs.map((s) => `"${s.email}","${s.source}","${new Date(s.subscribedAt).toLocaleString()}","${s.status}"`)].join('\n');
    const encodedUri = encodeURI(csvContent);
    const a = document.createElement('a');
    a.href = encodedUri;
    a.download = `qni_newsletter_subscribers_${Date.now()}.csv`;
    a.click();
  };

  // Filtered lists based on search query
  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredJoins = joins.filter(
    (j) =>
      j.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.position.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const registrationEventOptions = Array.from(new Map(registrations.map((r) => [r.eventId, r.eventTitle])).entries());
  const activeRegistrationEvent = selectedRegistrationEvent || registrationEventOptions[0]?.[0] || 'all';

  const filteredRegs = registrations.filter(
    (r) =>
      (activeRegistrationEvent === 'all' || r.eventId === activeRegistrationEvent) && (
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.eventTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.token || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
  );

  const filteredResearchApps = researchApps.filter(
    (r) =>
      r.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.institution.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.projectTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.researchDomain.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredNewsletter = newsletterSubs.filter(
    (s) =>
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Country distribution — Join Us applicants grouped by country, top 8 +
  // an "Other" bucket for the long tail, sorted by count descending.
  const countryData = (() => {
    const counts: Record<string, number> = {};
    joins.forEach((j) => {
      const c = (j.country || 'Unknown').trim() || 'Unknown';
      counts[c] = (counts[c] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 8);
    const restCount = sorted.slice(8).reduce((sum, [, c]) => sum + c, 0);
    if (restCount > 0) top.push(['Other', restCount]);
    return top.map(([country, count]) => ({ country, count }));
  })();
  const maxCountryCount = Math.max(...countryData.map((d) => d.count), 1);

  // IF NOT AUTHENTICATED -> SHOW ADMIN LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 relative overflow-hidden font-sans">
        {/* Glow ambient background */}
        <div className="absolute w-[600px] h-[350px] bg-foreground/5 blur-[160px] rounded-full pointer-events-none" />

        <div className="w-full max-w-md bg-card border border-border/80 rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-foreground text-background flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-display font-bold text-foreground tracking-tight">Admin Console</h1>
            <p className="text-xs text-muted-foreground font-mono">Authenticate to access QNexus Executive Console</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
                Admin Username / Email
              </label>
              <input
                type="text"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter username or email"
                className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-foreground/50 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-foreground/50 transition-colors"
              />
            </div>

            {loginError && (
              <p className="text-xs text-rose-500 font-medium text-center">{loginError}</p>
            )}

            <Button type="submit" disabled={isLoggingIn} size="lg" className="w-full h-12 rounded-xl bg-foreground text-background font-semibold flex items-center justify-center gap-2">
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-background" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Unlock Executive Console</span>
              )}
            </Button>
          </form>

          <div className="text-center pt-2">
            <Link href="/" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              ← Return to Main Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // IF AUTHENTICATED -> SHOW ADMIN DASHBOARD
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 border-b border-foreground/10 bg-background/95 backdrop-blur-md px-6 py-4">
        <div className="max-w-[1500px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-2 rounded-xl hover:bg-foreground/5 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-display font-bold text-foreground tracking-tight">QNexus Executive Admin</h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] font-mono font-bold uppercase flex items-center gap-1">
                  <Database className="w-3 h-3" /> Real DB Ready
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-mono">Control Center & Real-Time Data Portal</p>
            </div>
          </div>

          {/* Quick Actions & Logout */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search all records..."
                className="pl-9 pr-4 py-2 rounded-full border border-foreground/15 bg-foreground/5 text-foreground placeholder:text-muted-foreground text-xs focus:outline-none focus:border-foreground/40 w-48 sm:w-64 transition-all"
              />
            </div>
            <Button variant="outline" size="sm" onClick={refreshData} className="rounded-full text-xs gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
            <Button size="sm" onClick={handleExportData} className="rounded-full text-xs gap-1.5 bg-foreground text-background">
              <Download className="w-3.5 h-3.5" /> Export Data
            </Button>
            <Button size="sm" variant="ghost" onClick={handleLogout} className="rounded-full text-xs gap-1 text-rose-500 hover:text-rose-600">
              <LogOut className="w-3.5 h-3.5" /> Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="flex-1 max-w-[1500px] w-full mx-auto p-6 lg:p-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="p-2 rounded-2xl border border-foreground/10 bg-foreground/5 space-y-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'overview'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4" />
                <span>Overview & Analytics</span>
              </div>
              <Sparkles className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('contacts')}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'contacts'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4" />
                <span>Contact Inquiries</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-foreground/15 font-bold">
                {contacts.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('joins')}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'joins'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>Join Applications</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-foreground/15 font-bold">
                {joins.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('registrations')}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'registrations'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <CalendarCheck className="w-4 h-4" />
                <span>Event Registrations</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-foreground/15 font-bold">
                {registrations.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('research')}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'research'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <GraduationCap className="w-4 h-4 text-cyan-400" />
                <span>Research Grants</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold">
                {researchApps.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('blogs')}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'blogs'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <PenSquare className="w-4 h-4 text-purple-400" />
                <span>Blogs Management</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-foreground/15 font-bold">
                {blogs.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('writer-activity');
                loadWriterActivities();
              }}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'writer-activity'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-violet-400" />
                <span>Writer Activity</span>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                Live
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('newsletter');
              }}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'newsletter'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <Send className="w-4 h-4 text-emerald-400" />
                <span>Newsletter</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                {newsletterSubs.length}
              </span>
            </button>

            {/* Admin Access Control */}
            <button
              onClick={() => {
                setActiveTab('admin-access');
                loadAdminUsers();
              }}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'admin-access'
                  ? 'bg-foreground text-background shadow-md'
                  : 'text-foreground/70 hover:bg-foreground/10 hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <span>Admin Access</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold">
                {adminUsers.length}
              </span>
            </button>

            <Link
              href="/team-portal"
              target="_blank"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-purple-700 dark:text-purple-300 bg-purple-500/15 dark:bg-purple-500/10 hover:bg-purple-500/25 dark:hover:bg-purple-500/20 border border-purple-500/30 dark:border-purple-500/20 transition-all mt-2"
            >
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4" />
                <span>Team Writer Portal</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/event-agent"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 dark:bg-emerald-500/10 hover:bg-emerald-500/25 dark:hover:bg-emerald-500/20 border border-emerald-500/30 dark:border-emerald-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="w-4 h-4" />
                <span>Event Listing Agent</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/events"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 dark:bg-emerald-500/10 hover:bg-emerald-500/25 dark:hover:bg-emerald-500/20 border border-emerald-500/30 dark:border-emerald-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <CalendarCheck className="w-4 h-4" />
                <span>+ Create & Manage Events</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/team"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/15 dark:bg-amber-500/10 hover:bg-amber-500/25 dark:hover:bg-amber-500/20 border border-amber-500/30 dark:border-amber-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>Edit Team Members</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/settings"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-sky-700 dark:text-sky-400 bg-sky-500/15 dark:bg-sky-500/10 hover:bg-sky-500/25 dark:hover:bg-sky-500/20 border border-sky-500/30 dark:border-sky-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4" />
                <span>+ Edit Contact Details</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/broadcast"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-white bg-[#111318] hover:bg-black border border-black/40 shadow-md transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <Send className="w-4 h-4" />
                <span>+ Send Email Broadcast</span>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-white/70" />
            </Link>

            <Link
              href="/admin/feedback"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/15 dark:bg-amber-500/10 hover:bg-amber-500/25 dark:hover:bg-amber-500/20 border border-amber-500/30 dark:border-amber-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <Star className="w-4 h-4" />
                <span>+ Feedback & Testimonials</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/social-post"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-purple-700 dark:text-purple-400 bg-purple-500/15 dark:bg-purple-500/10 hover:bg-purple-500/25 dark:hover:bg-purple-500/20 border border-purple-500/30 dark:border-purple-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <Share2 className="w-4 h-4" />
                <span>+ Post to All Platforms</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/speakers"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-cyan-700 dark:text-cyan-400 bg-cyan-500/15 dark:bg-cyan-500/10 hover:bg-cyan-500/25 dark:hover:bg-cyan-500/20 border border-cyan-500/30 dark:border-cyan-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <UserPlus className="w-4 h-4" />
                <span>Speakers & Form Link</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/team-applications"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-cyan-700 dark:text-cyan-400 bg-cyan-500/15 dark:bg-cyan-500/10 hover:bg-cyan-500/25 dark:hover:bg-cyan-500/20 border border-cyan-500/30 dark:border-cyan-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <UserPlus className="w-4 h-4" />
                <span>+ Team Applications</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/winter-school-applicants"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-500/15 dark:bg-indigo-500/10 hover:bg-indigo-500/25 dark:hover:bg-indigo-500/20 border border-indigo-500/30 dark:border-indigo-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <GraduationCap className="w-4 h-4" />
                <span>Winter school applicants</span>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold">
                {!winterSchoolStats.loaded ? '…' : winterSchoolStats.error ? '!' : winterSchoolStats.total}
              </span>
            </Link>

            <Link
              href="/admin/winter-school"
              className="w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-500/15 dark:bg-indigo-500/10 hover:bg-indigo-500/25 dark:hover:bg-indigo-500/20 border border-indigo-500/30 dark:border-indigo-500/20 transition-all mt-1"
            >
              <div className="flex items-center gap-3">
                <GraduationCap className="w-4 h-4" />
                <span>+ Winter School Applications</span>
              </div>
              <Sparkles className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Database Active Status Card */}
          <div className="p-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-2 text-xs font-mono">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold font-sans text-sm">
              <Database className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>MongoDB Cloud Active</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Connected to MongoDB Atlas cluster. Submissions and changes automatically sync with cloud database.
            </p>
          </div>
        </aside>

        {/* Content Panel */}
        <main className="lg:col-span-9 space-y-8">
          {/* TAB 1: OVERVIEW & ANALYTICS */}
          {activeTab === 'overview' && (
            <div className="space-y-8 animate-in fade-in duration-300">
              {/* KPI Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 backdrop-blur-md space-y-1.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[11px] uppercase tracking-wider">Contacts</span>
                    <Mail className="w-3.5 h-3.5 text-sky-500" />
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground">{contacts.length}</p>
                  <p className="text-[10px] text-emerald-500 font-mono">
                    {contacts.filter((c) => c.status === 'New').length} Pending
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 backdrop-blur-md space-y-1.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[11px] uppercase tracking-wider">Joins</span>
                    <Users className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground">{joins.length}</p>
                  <p className="text-[10px] text-amber-500 font-mono">
                    {joins.filter((j) => j.status === 'Pending').length} Pending
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 backdrop-blur-md space-y-1.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[11px] uppercase tracking-wider">Events</span>
                    <CalendarCheck className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground">{registrations.length}</p>
                  <p className="text-[10px] text-emerald-500 font-mono">
                    {registrations.filter((r) => r.status === 'Confirmed').length} Confirmed
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 backdrop-blur-md space-y-1.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[11px] uppercase tracking-wider">Grants</span>
                    <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground">{researchApps.length}</p>
                  <p className="text-[10px] text-cyan-400 font-mono">
                    {researchApps.filter((r) => r.status === 'Under Review').length} Reviewing
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 backdrop-blur-md space-y-1.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[11px] uppercase tracking-wider">Newsletter</span>
                    <Send className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground">{newsletterSubs.length}</p>
                  <p className="text-[10px] text-emerald-400 font-mono">
                    {newsletterSubs.filter((s) => s.status === 'Active').length} Active
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 backdrop-blur-md space-y-1.5">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[11px] uppercase tracking-wider">Blogs</span>
                    <PenSquare className="w-3.5 h-3.5 text-purple-400" />
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground">{blogs.length}</p>
                  <p className="text-[10px] text-purple-400 font-mono">
                    {blogs.filter((b) => b.status === 'Published').length} Published
                  </p>
                </div>
              </div>

              {/* Winter School Applicants Action Card */}
              <div className="p-5 sm:p-6 rounded-3xl border border-indigo-500/30 bg-indigo-500/[0.06] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display text-lg font-bold text-foreground">
                        Winter school applicants
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-mono font-bold">
                        {!winterSchoolStats.loaded
                          ? 'Loading count...'
                          : winterSchoolStats.error
                            ? 'DB unavailable'
                            : `${winterSchoolStats.total} Applicants`}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-1">
                      {!winterSchoolStats.loaded
                        ? 'Manage QuantumXAI Winter School applications and dispatch targeted applicant emails.'
                        : winterSchoolStats.error
                          ? winterSchoolStats.error
                          : `${winterSchoolStats.sent} emailed · ${Math.max(0, winterSchoolStats.total - winterSchoolStats.sent)} not yet emailed · Review registrations & send bulk updates`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/admin/winter-school-applicants"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Winter school applicants</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Writer Activity Quick Tracker Banner */}
              <div className="p-4 sm:p-5 rounded-3xl border border-violet-500/30 bg-violet-500/[0.04] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-violet-500/20 text-violet-400 flex items-center justify-center font-bold">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-foreground">
                        Writer Activity Tracking Active: <span className="text-violet-400">vishruti0129@gmail.com</span>
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Active Writer
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      {writerActivities.filter((a) => a.writerEmail === 'vishruti0129@gmail.com').length} tracked events • Logins, draft edits, published blogs and image uploads are synced in real-time.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActivityFilterWriter('vishruti0129@gmail.com');
                      setActiveTab('writer-activity');
                      loadWriterActivities();
                    }}
                    className="rounded-xl h-8 px-3 gap-1.5 text-xs text-violet-400 border-violet-500/30 hover:bg-violet-500/10"
                  >
                    View Activity Stream →
                  </Button>
                </div>
              </div>

              {/* Country Distribution */}
              <div className="p-6 sm:p-8 rounded-3xl border border-foreground/15 bg-background shadow-xl space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-xl font-bold text-foreground">Where Members Are From</h3>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">Join Us applicants by country</p>
                  </div>
                  <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>

                {countryData.length === 0 ? (
                  <p className="text-xs font-mono text-muted-foreground text-center py-8">
                    No country data yet — it'll fill in as Join Us applications come in.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {countryData.map(({ country, count }) => (
                      <div key={country} className="flex items-center gap-3" title={`${country}: ${count}`}>
                        <span className="w-28 sm:w-36 shrink-0 text-xs text-foreground/70 truncate">{country}</span>
                        <div className="flex-1 h-6 rounded-md bg-foreground/5 overflow-hidden">
                          <div
                            className="h-full rounded-md bg-blue-600 dark:bg-blue-500 transition-all"
                            style={{ width: `${Math.max((count / maxCountryCount) * 100, 3)}%` }}
                          />
                        </div>
                        <span className="w-8 shrink-0 text-xs font-mono font-semibold text-foreground text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Activity Stream */}
              <div className="p-8 rounded-3xl border border-foreground/15 bg-background shadow-xl space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold text-foreground">Recent Submissions Activity</h3>
                  <span className="text-xs font-mono text-muted-foreground">Latest Live Entries</span>
                </div>

                <div className="space-y-3">
                  {contacts.length === 0 && joins.length === 0 && (
                    <div className="p-8 rounded-2xl border border-foreground/10 bg-foreground/[0.02] text-center text-xs font-mono text-muted-foreground">
                      No submissions yet. Live entries from Contact, Join Us, and Registrations will appear here in real-time.
                    </div>
                  )}

                  {contacts.slice(0, 3).map((c) => (
                    <div key={c.id} className="p-4 rounded-2xl border border-foreground/10 bg-foreground/5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{c.name} <span className="text-xs font-normal text-muted-foreground">({c.company})</span></p>
                          <p className="text-xs text-muted-foreground line-clamp-1">{c.subject}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-foreground/10 text-foreground font-semibold">
                        Contact • {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}

                  {joins.slice(0, 3).map((j) => (
                    <div key={j.id} className="p-4 rounded-2xl border border-foreground/10 bg-foreground/5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{j.fullName} <span className="text-xs font-normal text-muted-foreground">({j.company})</span></p>
                          <p className="text-xs text-muted-foreground">{j.position} • {j.country}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">
                        Join Us • {new Date(j.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CONTACT ENQUIRIES TABLE */}
          {activeTab === 'contacts' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground">Contact Inquiries</h3>
                  <p className="text-xs text-muted-foreground font-mono">Manage and update incoming portal messages.</p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  Showing {filteredContacts.length} of {contacts.length} entries
                </span>
              </div>

              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">Sender</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Subject</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {filteredContacts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-xs font-mono text-muted-foreground">
                            No contact inquiries yet. New submissions will appear here live.
                          </td>
                        </tr>
                      ) : (
                        filteredContacts.map((c) => (
                          <tr key={c.id} className="hover:bg-foreground/[0.02] transition-colors">
                            <td className="p-4">
                              <p className="font-bold text-foreground">{c.name}</p>
                              <p className="text-xs text-muted-foreground">{c.email}</p>
                            </td>
                            <td className="p-4">
                              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-foreground/10 text-foreground">
                                {c.inquiryType}
                              </span>
                            </td>
                            <td className="p-4">
                              <p className="text-sm font-medium text-foreground line-clamp-1">{c.subject}</p>
                            </td>
                            <td className="p-4 text-xs font-mono text-muted-foreground">
                              {new Date(c.createdAt).toLocaleDateString()}
                            </td>
                            <td className="p-4">
                              <select
                                value={c.status}
                                onChange={(e) => handleContactStatus(c.id, e.target.value as any)}
                                className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-foreground/10 border border-foreground/15 text-foreground focus:outline-none"
                              >
                                <option value="New">New</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                              </select>
                            </td>
                            <td className="p-4 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedDetail({ type: 'contact', data: c })}
                                className="h-8 px-3 rounded-full text-xs gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> View
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: JOIN APPLICATIONS TABLE */}
          {activeTab === 'joins' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground">Join Applications</h3>
                  <p className="text-xs text-muted-foreground font-mono">Review candidate profiles for QNexus network access.</p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  Showing {filteredJoins.length} of {joins.length} entries
                </span>
              </div>

              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">Applicant</th>
                        <th className="p-4">Organization & Role</th>
                        <th className="p-4">Expertise</th>
                        <th className="p-4">Country</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {filteredJoins.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-xs font-mono text-muted-foreground">
                            No join applications yet. New applicant submissions will appear here live.
                          </td>
                        </tr>
                      ) : (
                        filteredJoins.map((j) => (
                          <tr key={j.id} className="hover:bg-foreground/[0.02] transition-colors">
                            <td className="p-4">
                              <p className="font-bold text-foreground">{j.fullName}</p>
                              <p className="text-xs text-muted-foreground">{j.email}</p>
                            </td>
                            <td className="p-4">
                              <p className="font-medium text-foreground text-xs">{j.company}</p>
                              <p className="text-xs text-muted-foreground">{j.position}</p>
                            </td>
                            <td className="p-4">
                              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-foreground/10 text-foreground font-semibold">
                                {j.expertise}
                              </span>
                            </td>
                            <td className="p-4 text-xs font-mono text-muted-foreground">{j.country}</td>
                            <td className="p-4">
                              <select
                                value={j.status}
                                onChange={(e) => handleJoinStatus(j.id, e.target.value as any)}
                                className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-foreground/10 border border-foreground/15 text-foreground focus:outline-none"
                              >
                                <option value="Pending">Pending</option>
                                <option value="Approved">Approved</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                            <td className="p-4 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedDetail({ type: 'join', data: j })}
                                className="h-8 px-3 rounded-full text-xs gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> View
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EVENT REGISTRATIONS TABLE */}
          {activeTab === 'registrations' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground">Event Registrations</h3>
                  <p className="text-xs text-muted-foreground font-mono">Track participant seats for workshops & hackathons.</p>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <select
                    value={activeRegistrationEvent}
                    onChange={(e) => setSelectedRegistrationEvent(e.target.value)}
                    className="text-xs font-mono px-3 py-2 rounded-lg bg-background border border-foreground/15 text-foreground focus:outline-none"
                    aria-label="Filter registrations by event"
                  >
                    <option value="all">All Events</option>
                    {registrationEventOptions.map(([eventId, eventTitle]) => (
                      <option key={eventId} value={eventId}>{eventTitle}</option>
                    ))}
                  </select>
                  <span className="text-xs font-mono text-muted-foreground">
                    Showing {filteredRegs.length} of {registrations.length} entries
                  </span>
                </div>
              </div>

              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">Registrant</th>
                        <th className="p-4">Event Title</th>
                        <th className="p-4">Organization</th>
                        <th className="p-4">Level</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {filteredRegs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-xs font-mono text-muted-foreground">
                            No event registrations yet. Real event signups will appear here live.
                          </td>
                        </tr>
                      ) : (
                        filteredRegs.map((r) => (
                          <tr key={r.id} className="hover:bg-foreground/[0.02] transition-colors">
                            <td className="p-4">
                              <p className="font-bold text-foreground">{r.name}</p>
                              <p className="text-xs text-muted-foreground">{r.email}</p>
                            </td>
                            <td className="p-4">
                              <p className="font-medium text-foreground text-xs line-clamp-1">{r.eventTitle}</p>
                              {r.teamName && <p className="text-[10px] font-mono text-amber-500">Team: {r.teamName}</p>}
                            </td>
                            <td className="p-4 text-xs text-muted-foreground">{r.organization}</td>
                            <td className="p-4">
                              <span className="text-xs font-mono px-2 py-0.5 rounded bg-foreground/10 text-foreground">
                                {r.background}
                              </span>
                            </td>
                            <td className="p-4">
                              <select
                                value={r.status}
                                onChange={(e) => handleRegStatus(r.id, e.target.value as any)}
                                className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-foreground/10 border border-foreground/15 text-foreground focus:outline-none"
                              >
                                <option value="Confirmed">Confirmed</option>
                                <option value="Attended">Attended</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="p-4 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedDetail({ type: 'reg', data: r })}
                                className="h-8 px-3 rounded-full text-xs gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> View
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RESEARCH GRANT APPLICATIONS TABLE */}
          {activeTab === 'research' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
                    <GraduationCap className="w-6 h-6 text-cyan-400" />
                    <span>Research Grant Proposals</span>
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    Review and evaluate student and researcher grant proposals.
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  Showing {filteredResearchApps.length} of {researchApps.length} entries
                </span>
              </div>

              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">Applicant / Institution</th>
                        <th className="p-4">Project Title & Domain</th>
                        <th className="p-4">Academic Level</th>
                        <th className="p-4">Paper Status</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {filteredResearchApps.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-xs font-mono text-muted-foreground">
                            No research grant applications yet. Submissions from the Research Portal will appear here live.
                          </td>
                        </tr>
                      ) : (
                        filteredResearchApps.map((r) => (
                          <tr key={r.id} className="hover:bg-foreground/[0.02] transition-colors">
                            <td className="p-4">
                              <p className="font-bold text-foreground">{r.fullName}</p>
                              <p className="text-xs text-muted-foreground">{r.email}</p>
                              <p className="text-[11px] text-cyan-400 font-mono mt-0.5">{r.institution}</p>
                            </td>
                            <td className="p-4 max-w-[280px]">
                              <p className="font-semibold text-foreground text-xs line-clamp-1">{r.projectTitle}</p>
                              <p className="text-[11px] text-muted-foreground line-clamp-1">{r.researchDomain}</p>
                              {r.supportTypes && r.supportTypes.length > 0 && (
                                <div className="flex gap-1 flex-wrap mt-1">
                                  {r.supportTypes.slice(0, 2).map((st: string) => (
                                    <span key={st} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400">
                                      {st}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="p-4 text-xs font-mono text-muted-foreground">{r.programLevel}</td>
                            <td className="p-4 text-xs font-mono text-foreground/80">{r.currentPaperStatus}</td>
                            <td className="p-4 text-xs font-mono text-muted-foreground">
                              {new Date(r.createdAt).toLocaleDateString()}
                            </td>
                            <td className="p-4">
                              <select
                                value={r.status}
                                onChange={(e) => handleResearchStatus(r.id, e.target.value as any)}
                                className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-foreground/10 border border-foreground/15 text-foreground focus:outline-none"
                              >
                                <option value="Under Review">Under Review</option>
                                <option value="Approved">Approved</option>
                                <option value="Funded">Funded</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                            <td className="p-4 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedDetail({ type: 'research', data: r })}
                                className="h-8 px-3 rounded-full text-xs gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> View
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: BLOGS MANAGEMENT TABLE */}
          {activeTab === 'blogs' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {blogSaveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {blogSaveSuccess}
                </div>
              )}

              {/* Inline Blog Editor Modal */}
              {showBlogEditor && (
                <div className="border border-foreground/15 bg-foreground/[0.03] rounded-3xl p-6 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-foreground/10 pb-3">
                    <div className="flex items-center gap-2">
                      {editingBlogId ? <Pencil className="w-5 h-5 text-amber-400" /> : <Plus className="w-5 h-5 text-purple-400" />}
                      <h3 className="font-display text-xl font-bold">{editingBlogId ? 'Edit Blog Post' : 'Create Blog Post'}</h3>
                    </div>
                    <button onClick={() => setShowBlogEditor(false)} className="p-1.5 rounded-full hover:bg-foreground/10"><X className="w-4 h-4" /></button>
                  </div>
                  <form onSubmit={handleBlogSave} className="grid sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Title *</label>
                      <input required type="text" value={blogFormData.title} onChange={e => setBlogFormData(p => ({...p, title: e.target.value}))}
                        placeholder="Blog post title" className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Category</label>
                      <input type="text" value={blogFormData.category} onChange={e => setBlogFormData(p => ({...p, category: e.target.value}))}
                        placeholder="Quantum Algorithms" className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Status</label>
                      <select value={blogFormData.status} onChange={e => setBlogFormData(p => ({...p, status: e.target.value as any}))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50">
                        <option value="Published">Published</option>
                        <option value="Draft">Draft</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Author Name *</label>
                      <input required type="text" value={blogFormData.authorName} onChange={e => setBlogFormData(p => ({...p, authorName: e.target.value}))}
                        placeholder="Dr. Ramesh Nair" className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Author Role</label>
                      <input type="text" value={blogFormData.authorRole} onChange={e => setBlogFormData(p => ({...p, authorRole: e.target.value}))}
                        placeholder="CTO & Co-Founder" className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Read Time</label>
                      <input type="text" value={blogFormData.readTime} onChange={e => setBlogFormData(p => ({...p, readTime: e.target.value}))}
                        placeholder="6 min read" className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    {/* Cover Image with Cloudinary Upload */}
                    <div className="sm:col-span-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-mono uppercase text-muted-foreground">
                          Cover Image (Cloudinary Upload or URL)
                        </label>
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-foreground/10 hover:bg-foreground/15 text-foreground text-xs font-mono transition-colors">
                          {blogUploading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5 text-purple-400" />
                              <span>Upload File (Cloudinary)</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={blogUploading}
                            onChange={handleBlogFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <input
                        type="url"
                        value={blogFormData.coverImage}
                        onChange={(e) => setBlogFormData((p) => ({ ...p, coverImage: e.target.value }))}
                        placeholder="https://res.cloudinary.com/... or https://images.unsplash.com/..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-xs font-mono text-foreground focus:outline-none focus:border-foreground/50"
                      />

                      {blogFormData.coverImage && (
                        <div className="relative mt-2 w-full h-36 rounded-xl overflow-hidden border border-foreground/15 bg-foreground/5">
                          <img
                            src={blogFormData.coverImage}
                            alt="Cover Preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setBlogFormData((p) => ({ ...p, coverImage: '' }))}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                            title="Remove Image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Tags (comma-separated)</label>
                      <input type="text" value={blogFormData.tags} onChange={e => setBlogFormData(p => ({...p, tags: e.target.value}))}
                        placeholder="VQE, Qiskit, Optimization" className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Excerpt *</label>
                      <textarea required rows={2} value={blogFormData.excerpt} onChange={e => setBlogFormData(p => ({...p, excerpt: e.target.value}))}
                        placeholder="Brief description shown on blog listing..." className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div className="sm:col-span-2">
                      <RichArticleEditor
                        value={blogRich}
                        onChange={(patch) => setBlogRich((prev) => ({ ...prev, ...patch }))}
                        title={blogFormData.title}
                        excerpt={blogFormData.excerpt}
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-3">
                      <label className="flex items-center gap-2 cursor-pointer text-sm">
                        <input type="checkbox" checked={blogFormData.featured} onChange={e => setBlogFormData(p => ({...p, featured: e.target.checked}))} className="rounded" />
                        <span className="text-muted-foreground font-mono text-xs">Mark as Featured</span>
                      </label>
                    </div>
                    {blogSaveErrors.length > 0 && (
                      <ul className="sm:col-span-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 space-y-1">
                        {blogSaveErrors.map((error) => <li key={error}>{error}</li>)}
                      </ul>
                    )}
                    <div className="sm:col-span-2 flex gap-3">
                      <Button type="submit" disabled={blogSaving} className="flex-1 h-11 rounded-xl bg-foreground text-background font-semibold text-sm">
                        {blogSaving ? 'Saving...' : editingBlogId ? 'Update Blog' : 'Publish Blog'}
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setShowBlogEditor(false)} className="h-11 px-5 rounded-xl">Cancel</Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Blog Writer Access — admin invites anyone by email, gets an
                  auto-generated password emailed to them for the Writer Portal */}
              <div className="border border-purple-500/20 bg-purple-500/5 rounded-3xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-purple-400" />
                    <div>
                      <h3 className="font-display text-lg font-bold text-foreground">Blog Writer Access</h3>
                      <p className="text-xs text-muted-foreground font-mono">
                        Give anyone blog-write access — they get an auto-generated password by email.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { setShowWriterInvite((v) => !v); setWriterInviteResult(null); }}
                    className="rounded-full text-xs gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> {showWriterInvite ? 'Close' : 'Invite Writer'}
                  </Button>
                </div>

                {showWriterInvite && (
                  <form onSubmit={handleInviteWriter} className="grid sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Name *</label>
                      <input required type="text" value={writerForm.name}
                        onChange={(e) => setWriterForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="e.g. Aisha Patel"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-muted-foreground mb-1">Email *</label>
                      <input required type="email" value={writerForm.email}
                        onChange={(e) => setWriterForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="aisha@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                    </div>
                    <div className="flex gap-2">
                      <input type="text" value={writerForm.role}
                        onChange={(e) => setWriterForm((p) => ({ ...p, role: e.target.value }))}
                        placeholder="Guest Contributor"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50" />
                      <Button type="submit" disabled={writerInviting}
                        className="h-11 px-5 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-xs shrink-0">
                        {writerInviting ? 'Sending...' : 'Send'}
                      </Button>
                    </div>
                  </form>
                )}

                {writerInviteResult && (
                  <div className="p-3.5 rounded-xl bg-foreground/5 border border-foreground/10 text-xs font-mono text-foreground flex items-center gap-2 flex-wrap">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                    <span>{writerInviteResult.message}</span>
                    {writerInviteResult.password && (
                      <code className="px-2 py-0.5 rounded bg-foreground/10 font-bold">{writerInviteResult.password}</code>
                    )}
                  </div>
                )}

                {blogWriters.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {blogWriters.map((w) => {
                      const isVishruti = w.email.toLowerCase() === 'vishruti0129@gmail.com';
                      return (
                        <div key={w.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border ${isVishruti ? 'border-violet-500/30 bg-violet-500/[0.04]' : 'border-foreground/10 bg-background'}`}>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-foreground truncate">{w.name}</p>
                              <span className="text-xs text-muted-foreground font-mono">({w.role})</span>
                              {isVishruti && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-violet-500/20 text-violet-400 border border-violet-500/30">
                                  <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                                  Target Writer • Live Monitored
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground font-mono truncate">{w.email}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setActivityFilterWriter(w.email);
                                setActiveTab('writer-activity');
                                loadWriterActivities();
                              }}
                              className="rounded-xl h-8 px-3 gap-1.5 text-xs text-violet-400 border-violet-500/30 hover:bg-violet-500/10"
                            >
                              <Activity className="w-3.5 h-3.5" /> Track Activity
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={inviteSending}
                              onClick={() => handleResendWriterInvite(w.email)}
                              className="rounded-xl h-8 px-3 gap-1.5 text-xs text-foreground/80 hover:bg-foreground/5"
                            >
                              <Send className="w-3.5 h-3.5" /> Resend Invite
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRevokeWriter(w)}
                              className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-xl h-8 px-3 gap-1 text-xs shrink-0"
                            >
                              <ShieldOff className="w-3.5 h-3.5" /> Revoke
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground">Blog Articles Management</h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    Overview and moderation of team member & executive blog posts.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Button onClick={handleBlogCreate}
                    className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-foreground/90 transition-all h-9">
                    <Plus className="w-3.5 h-3.5" /> New Blog
                  </Button>
                  <Link href="/team-portal" target="_blank"
                    className="px-4 py-2 rounded-xl border border-foreground/15 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-foreground/5 transition-all">
                    Team Portal →
                  </Link>
                </div>
              </div>

              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">Article</th>
                        <th className="p-4">Author</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Featured</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {blogs.map((b) => (
                        <tr key={b.id} className="hover:bg-foreground/[0.02] transition-colors">
                          <td className="p-4">
                            <p className="font-bold text-foreground line-clamp-1">{b.title}</p>
                            <p className="text-xs text-muted-foreground font-mono">/blog/{b.slug}</p>
                          </td>
                          <td className="p-4">
                            <p className="font-medium text-foreground text-xs">{b.author.name}</p>
                            <p className="text-[10px] text-muted-foreground">{b.author.role}</p>
                          </td>
                          <td className="p-4">
                            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-foreground/10 text-foreground">
                              {b.category}
                            </span>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleBlogToggleFeatured(b)}
                              className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 font-mono transition-all ${
                                b.featured
                                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold'
                                  : 'bg-foreground/5 border-foreground/10 text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              <Star className={`w-3.5 h-3.5 ${b.featured ? 'fill-amber-400' : ''}`} />
                              {b.featured ? 'Featured' : 'Normal'}
                            </button>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleBlogToggleStatus(b)}
                              className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-all ${
                                b.status === 'Published'
                                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                  : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                              }`}
                            >
                              {b.status}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleBlogEdit(b)}
                                className="p-1.5 rounded-lg hover:bg-amber-500/10 text-xs text-amber-400"
                                title="Edit Blog"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <Link
                                href={`/blog/${b.slug}`}
                                target="_blank"
                                className="p-1.5 rounded-lg hover:bg-foreground/10 text-xs text-muted-foreground hover:text-foreground"
                                title="Public View"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                onClick={() => handleBlogDelete(b.id)}
                                className="p-1.5 rounded-lg hover:bg-rose-500/10 text-xs text-rose-400"
                                title="Delete Blog"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: NEWSLETTER SUBSCRIBERS TABLE */}
          {activeTab === 'newsletter' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-2xl font-bold text-foreground">Newsletter Subscribers</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-mono font-bold">
                      {newsletterSubs.length} Live
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono">
                    Users who joined via website footer for quantum updates, events & grants.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    onClick={() => {
                      const allEmails = newsletterSubs.map((s) => s.email).join(', ');
                      navigator.clipboard.writeText(allEmails);
                      alert(`Copied ${newsletterSubs.length} email addresses to clipboard!`);
                    }}
                    variant="outline"
                    className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-foreground/5 transition-all h-9"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy All Emails
                  </Button>
                  <Button
                    onClick={handleExportNewsletterCSV}
                    className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-foreground/90 transition-all h-9"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </Button>
                </div>
              </div>

              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">#</th>
                        <th className="p-4">Subscriber Email</th>
                        <th className="p-4">Source</th>
                        <th className="p-4">Subscribed Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {filteredNewsletter.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-xs font-mono text-muted-foreground">
                            {searchQuery ? 'No subscribers match your search query.' : 'No newsletter subscribers yet. Submissions from the website footer will appear here live.'}
                          </td>
                        </tr>
                      ) : (
                        filteredNewsletter.map((sub, idx) => (
                          <tr key={sub.id} className="hover:bg-foreground/[0.02] transition-colors">
                            <td className="p-4 font-mono text-xs text-muted-foreground">{idx + 1}</td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">{sub.email}</span>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(sub.email);
                                    setCopiedEmail(sub.id);
                                    setTimeout(() => setCopiedEmail(null), 2000);
                                  }}
                                  className="p-1 rounded hover:bg-foreground/10 text-muted-foreground hover:text-foreground transition-colors"
                                  title="Copy Email"
                                >
                                  {copiedEmail === sub.id ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-foreground/10 text-foreground">
                                {sub.source || 'Website Footer'}
                              </span>
                            </td>
                            <td className="p-4 text-xs font-mono text-muted-foreground">
                              {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'Recent'}
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                {sub.status || 'Active'}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => setSelectedDetail({ type: 'newsletter', data: sub })}
                                  className="p-1.5 rounded-lg hover:bg-foreground/10 text-xs text-muted-foreground hover:text-foreground"
                                  title="View Details"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleNewsletterDelete(sub.id)}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/10 text-xs text-rose-400"
                                  title="Delete Subscriber"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: WRITER ACTIVITY TRACKER */}
          {activeTab === 'writer-activity' && (
            <div className="space-y-8 animate-in fade-in duration-300">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-foreground/10">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-2xl font-bold text-foreground">Writer Activity & Audit Trail</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20 text-xs font-mono font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                      Live Monitoring
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono mt-1">
                    Continuous monitoring of writer logins, draft creation, publishing, editing, and media uploads.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    onClick={loadWriterActivities}
                    disabled={writerActivitiesLoading}
                    variant="outline"
                    className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-foreground/5 transition-all h-9"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${writerActivitiesLoading ? 'animate-spin' : ''}`} />
                    Refresh Logs
                  </Button>
                  <Link
                    href="/team-portal"
                    target="_blank"
                    className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-foreground/90 transition-all h-9"
                  >
                    Team Portal <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Toast Feedback */}
              {inviteToast && (
                <div className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 ${inviteToast.success ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
                  <div className="flex items-center gap-2">
                    {inviteToast.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <ShieldAlert className="w-4 h-4 shrink-0" />}
                    <span>{inviteToast.message}</span>
                  </div>
                  <button onClick={() => setInviteToast(null)} className="p-1 hover:opacity-70">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* TARGET WRITER SPOTLIGHT: vishruti0129@gmail.com */}
              <div className="border border-violet-500/30 bg-gradient-to-br from-violet-500/10 via-purple-500/[0.04] to-background rounded-3xl p-6 lg:p-8 shadow-xl space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-500/30 text-violet-400 flex items-center justify-center font-bold text-lg shrink-0">
                      V
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xl font-display font-bold text-foreground">Vishruti</h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Access Granted & Active
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 text-[11px] font-mono">
                          Target Tracked Contributor
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono mt-1">
                        vishruti0129@gmail.com • Role: Blog Writer & Content Contributor
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      disabled={inviteSending}
                      onClick={() => handleResendWriterInvite('vishruti0129@gmail.com')}
                      className="rounded-xl h-9 px-4 gap-2 text-xs bg-violet-600 hover:bg-violet-700 text-white font-semibold shadow-md transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {inviteSending ? 'Sending Credentials...' : 'Send / Resend Access Email'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActivityFilterWriter(activityFilterWriter === 'vishruti0129@gmail.com' ? 'all' : 'vishruti0129@gmail.com');
                      }}
                      className={`rounded-xl h-9 px-3 gap-1.5 text-xs transition-all ${
                        activityFilterWriter === 'vishruti0129@gmail.com'
                          ? 'bg-violet-500 text-white border-violet-500'
                          : 'border-violet-500/30 text-violet-400 hover:bg-violet-500/10'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      {activityFilterWriter === 'vishruti0129@gmail.com' ? 'Showing Vishruti Only' : 'Filter Her Logs'}
                    </Button>
                  </div>
                </div>

                {/* Credentials & Access Info Box */}
                <div className="grid sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-foreground/[0.03] border border-foreground/10 text-xs font-mono">
                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">Writer Portal URL</span>
                    <div className="flex items-center gap-2 text-foreground font-bold">
                      <span className="truncate">/team-portal</span>
                      <button
                        onClick={() => {
                          const url = `${window.location.origin}/team-portal`;
                          navigator.clipboard.writeText(url);
                          alert('Copied Portal URL to clipboard!');
                        }}
                        className="p-1 hover:text-foreground text-muted-foreground"
                        title="Copy Portal Link"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">Authorized Email</span>
                    <div className="flex items-center gap-2 text-foreground font-bold">
                      <span className="truncate">vishruti0129@gmail.com</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText('vishruti0129@gmail.com');
                          alert('Copied email to clipboard!');
                        }}
                        className="p-1 hover:text-foreground text-muted-foreground"
                        title="Copy Email"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">Login Password</span>
                    <div className="flex items-center gap-2 text-foreground font-bold">
                      <code className="px-2 py-0.5 rounded bg-foreground/10 font-mono text-emerald-400 font-bold">
                        Vishruti@QNG2026
                      </code>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText('Vishruti@QNG2026');
                          setCopiedPass(true);
                          setTimeout(() => setCopiedPass(false), 2000);
                        }}
                        className="p-1 hover:text-emerald-400 text-muted-foreground"
                        title="Copy Password"
                      >
                        {copiedPass ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Micro Stat Cards for Vishruti */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl border border-foreground/10 bg-background/50 space-y-1">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground block">Tracked Events</span>
                    <p className="text-xl font-bold font-display text-foreground">
                      {writerActivities.filter((a) => a.writerEmail === 'vishruti0129@gmail.com').length}
                    </p>
                    <span className="text-[10px] text-violet-400 font-mono">Continuous sync</span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-foreground/10 bg-background/50 space-y-1">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground block">Blogs Published</span>
                    <p className="text-xl font-bold font-display text-foreground">
                      {writerActivities.filter((a) => a.writerEmail === 'vishruti0129@gmail.com' && a.action === 'BLOG_CREATE').length}
                    </p>
                    <span className="text-[10px] text-emerald-400 font-mono">Live on /blog</span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-foreground/10 bg-background/50 space-y-1">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground block">Portal Logins</span>
                    <p className="text-xl font-bold font-display text-foreground">
                      {writerActivities.filter((a) => a.writerEmail === 'vishruti0129@gmail.com' && a.action === 'LOGIN').length}
                    </p>
                    <span className="text-[10px] text-sky-400 font-mono">Sessions logged</span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-foreground/10 bg-background/50 space-y-1">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground block">Last Active</span>
                    <p className="text-xs font-bold font-mono text-foreground truncate">
                      {(() => {
                        const lastAct = writerActivities.find((a) => a.writerEmail === 'vishruti0129@gmail.com');
                        return lastAct ? new Date(lastAct.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Ready for login';
                      })()}
                    </p>
                    <span className="text-[10px] text-amber-400 font-mono">Status: Ready</span>
                  </div>
                </div>
              </div>

              {/* FILTERS & SEARCH */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl border border-foreground/15 bg-background shadow-md">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono text-muted-foreground mr-1">Filter Writer:</span>
                  <button
                    onClick={() => setActivityFilterWriter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      activityFilterWriter === 'all'
                        ? 'bg-foreground text-background shadow-sm'
                        : 'bg-foreground/5 hover:bg-foreground/10 text-foreground'
                    }`}
                  >
                    All Writers
                  </button>
                  <button
                    onClick={() => setActivityFilterWriter('vishruti0129@gmail.com')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                      activityFilterWriter === 'vishruti0129@gmail.com'
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 border border-violet-500/20'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                    Vishruti
                  </button>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span className="text-muted-foreground">Action:</span>
                    <select
                      value={activityFilterAction}
                      onChange={(e) => setActivityFilterAction(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-foreground/5 border border-foreground/10 text-xs font-mono text-foreground focus:outline-none"
                    >
                      <option value="ALL">All Actions</option>
                      <option value="LOGIN">Logins</option>
                      <option value="BLOG_CREATE">Blog Created</option>
                      <option value="BLOG_UPDATE">Blog Updated</option>
                      <option value="BLOG_DELETE">Blog Deleted</option>
                      <option value="IMAGE_UPLOAD">Media Uploads</option>
                      <option value="ACCESS_GRANTED">Access Granted</option>
                      <option value="LOGOUT">Logouts</option>
                    </select>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search activity..."
                      value={activitySearchQuery}
                      onChange={(e) => setActivitySearchQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 rounded-xl bg-foreground/5 border border-foreground/10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-foreground/30 w-44"
                    />
                  </div>
                </div>
              </div>

              {/* ACTIVITY STREAM TABLE */}
              <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                      <tr>
                        <th className="p-4">Timestamp</th>
                        <th className="p-4">Action</th>
                        <th className="p-4">Writer</th>
                        <th className="p-4">Activity Description</th>
                        <th className="p-4">Client / IP Details</th>
                        <th className="p-4 text-right">Reference</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-foreground/10">
                      {(() => {
                        const filtered = writerActivities.filter((act) => {
                          const matchesWriter =
                            activityFilterWriter === 'all' ||
                            act.writerEmail.toLowerCase() === activityFilterWriter.toLowerCase();
                          const matchesAction =
                            activityFilterAction === 'ALL' || act.action === activityFilterAction;
                          const matchesSearch =
                            !activitySearchQuery ||
                            act.actionLabel.toLowerCase().includes(activitySearchQuery.toLowerCase()) ||
                            act.writerEmail.toLowerCase().includes(activitySearchQuery.toLowerCase()) ||
                            (act.details?.title && act.details.title.toLowerCase().includes(activitySearchQuery.toLowerCase()));
                          return matchesWriter && matchesAction && matchesSearch;
                        });

                        if (filtered.length === 0) {
                          return (
                            <tr>
                              <td colSpan={6} className="p-12 text-center text-xs font-mono text-muted-foreground space-y-2">
                                <Activity className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                                <p className="font-semibold text-foreground">No activity records found.</p>
                                <p>
                                  When writers log in, draft, edit, or publish articles through the Team Writer Portal (<code className="px-1.5 py-0.5 rounded bg-foreground/10">/team-portal</code>), all actions stream here automatically.
                                </p>
                              </td>
                            </tr>
                          );
                        }

                        return filtered.map((act) => {
                          const isVishruti = act.writerEmail.toLowerCase() === 'vishruti0129@gmail.com';
                          
                          // Action badge color
                          let badgeBg = 'bg-foreground/10 text-foreground border-foreground/20';
                          if (act.action === 'LOGIN') badgeBg = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                          if (act.action === 'BLOG_CREATE') badgeBg = 'bg-violet-500/15 text-violet-400 border-violet-500/30';
                          if (act.action === 'BLOG_UPDATE') badgeBg = 'bg-sky-500/10 text-sky-400 border-sky-500/20';
                          if (act.action === 'BLOG_DELETE') badgeBg = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                          if (act.action === 'IMAGE_UPLOAD') badgeBg = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                          if (act.action === 'ACCESS_GRANTED') badgeBg = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
                          if (act.action === 'LOGOUT') badgeBg = 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';

                          return (
                            <tr key={act.id} className={`hover:bg-foreground/[0.02] transition-colors ${isVishruti ? 'bg-violet-500/[0.02]' : ''}`}>
                              <td className="p-4 font-mono text-xs text-muted-foreground whitespace-nowrap">
                                <div className="flex flex-col">
                                  <span className="text-foreground font-semibold">
                                    {new Date(act.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {new Date(act.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </span>
                                </div>
                              </td>

                              <td className="p-4">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border inline-block ${badgeBg}`}>
                                  {act.action}
                                </span>
                              </td>

                              <td className="p-4">
                                <div className="flex items-center gap-2">
                                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${isVishruti ? 'bg-violet-500/20 text-violet-400' : 'bg-foreground/10 text-foreground'}`}>
                                    {act.writerName ? act.writerName[0]?.toUpperCase() : 'W'}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-foreground truncate">
                                      {act.writerName}
                                      {isVishruti && (
                                        <span className="ml-1.5 px-1.5 py-0.2 rounded text-[9px] font-mono bg-violet-500/20 text-violet-300">
                                          Tracked
                                        </span>
                                      )}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground font-mono truncate">{act.writerEmail}</p>
                                  </div>
                                </div>
                              </td>

                              <td className="p-4">
                                <div className="space-y-1 max-w-md">
                                  <p className="text-xs font-medium text-foreground">{act.actionLabel}</p>
                                  {act.details?.category && (
                                    <span className="inline-block px-2 py-0.5 rounded bg-foreground/5 text-[10px] font-mono text-muted-foreground">
                                      Category: {act.details.category}
                                    </span>
                                  )}
                                  {act.details?.status && (
                                    <span className="inline-block ml-1 px-2 py-0.5 rounded bg-emerald-500/10 text-[10px] font-mono text-emerald-400">
                                      {act.details.status}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="p-4 text-xs font-mono text-muted-foreground whitespace-nowrap">
                                <div>
                                  <p className="text-foreground/80">{act.ip || 'Local / Cloud'}</p>
                                  <p className="text-[10px] text-muted-foreground truncate max-w-[140px]" title={act.userAgent}>
                                    {act.userAgent ? (act.userAgent.includes('Chrome') ? 'Chrome Browser' : act.userAgent.includes('Firefox') ? 'Firefox' : 'Browser Session') : 'Standard Web'}
                                  </p>
                                </div>
                              </td>

                              <td className="p-4 text-right">
                                {act.details?.slug ? (
                                  <Link
                                    href={`/blog/${act.details.slug}`}
                                    target="_blank"
                                    className="p-1.5 rounded-lg hover:bg-foreground/10 text-xs text-violet-400 inline-flex items-center gap-1 font-mono"
                                    title="View Live Blog"
                                  >
                                    <Eye className="w-3.5 h-3.5" /> View
                                  </Link>
                                ) : (
                                  <span className="text-[11px] font-mono text-muted-foreground">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          {/* TAB: ADMIN ACCESS CONTROL */}
          {activeTab === 'admin-access' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-rose-500" />
                    Admin Access Control
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Grant or revoke admin dashboard access by email. Invited users get a 1-click magic link — no password needed.
                  </p>
                </div>
                <Button
                  onClick={() => { setShowAdminInvite(!showAdminInvite); setAdminInviteResult(null); }}
                  className="rounded-full gap-2 bg-rose-600 hover:bg-rose-700 text-white text-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  Grant Admin Access
                </Button>
              </div>

              {/* Result Toast */}
              {adminInviteResult && (
                <div className={`flex items-start gap-3 p-4 rounded-2xl border text-sm ${
                  adminInviteResult.success
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                }`}>
                  <span className="text-base">{adminInviteResult.success ? '✅' : '❌'}</span>
                  <span className="break-all">{adminInviteResult.message}</span>
                  <button onClick={() => setAdminInviteResult(null)} className="ml-auto shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Invite Form */}
              {showAdminInvite && (
                <div className="p-6 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-4">
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldAlert className="w-4 h-4 text-rose-500" />
                    <h3 className="font-semibold text-foreground text-sm">Invite New Admin</h3>
                  </div>
                  <form onSubmit={handleInviteAdmin} className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={adminForm.name}
                        onChange={(e) => setAdminForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Rahul Sharma"
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-rose-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={adminForm.email}
                        onChange={(e) => setAdminForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="rahul@example.com"
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-rose-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">Role</label>
                      <select
                        value={adminForm.role}
                        onChange={(e) => setAdminForm(f => ({ ...f, role: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-rose-500/60"
                      >
                        <option>Co-Admin</option>
                        <option>Event Manager</option>
                        <option>Content Manager</option>
                        <option>Operations Lead</option>
                        <option>Finance Lead</option>
                        <option>Community Manager</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3 flex gap-3 pt-1">
                      <Button
                        type="submit"
                        disabled={adminInviting}
                        className="rounded-full gap-2 bg-rose-600 hover:bg-rose-700 text-white"
                      >
                        {adminInviting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        {adminInviting ? 'Sending Invite...' : 'Send 1-Click Admin Invite'}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowAdminInvite(false)}
                        className="rounded-full text-muted-foreground"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    A magic 1-click login link (valid 30 days) will be emailed. No password required.
                  </p>
                </div>
              )}

              {/* Active Admins List */}
              <div className="rounded-2xl border border-border overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-foreground/5">
                  <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-rose-500" />
                    Active Admin Users
                    <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-500">{adminUsers.length}</span>
                  </h3>
                  <Button variant="ghost" size="sm" onClick={loadAdminUsers} disabled={adminUsersLoading} className="rounded-full gap-1.5 text-xs">
                    <RefreshCw className={`w-3.5 h-3.5 ${adminUsersLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>

                {adminUsersLoading ? (
                  <div className="flex items-center justify-center py-12 text-muted-foreground">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading admin users...
                  </div>
                ) : adminUsers.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <ShieldCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No additional admins yet.</p>
                    <p className="text-xs mt-1">Use the button above to grant someone admin access.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {adminUsers.map((user) => (
                      <div key={user.id || user.email} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-foreground/5 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center font-bold text-sm flex-shrink-0">
                            {(user.name || 'A')[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-foreground">{user.name}</div>
                            <div className="text-xs text-muted-foreground font-mono">{user.email}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                            {user.role || 'Co-Admin'}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {user.invitedAt ? new Date(user.invitedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recently'}
                          </span>
                          <div className="flex items-center gap-2 ml-auto sm:ml-0">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleResendAdminInvite(user.email)}
                              className="rounded-full gap-1.5 text-xs h-7"
                            >
                              <Send className="w-3 h-3" />
                              Resend
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRevokeAdmin(user)}
                              className="rounded-full gap-1.5 text-xs h-7 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                            >
                              <ShieldOff className="w-3 h-3" />
                              Revoke
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Info Box */}
              <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Security Note</p>
                  <p>Invited admins receive a 1-click magic login link valid for 30 days. They get full admin dashboard access. Revoke access anytime — revoked users cannot log in even with an old link.</p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Item Detail View Modal */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className="bg-card text-card-foreground border border-border w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedDetail(null)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-foreground/10 hover:bg-foreground/20 flex items-center justify-center text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-2xl font-display font-bold text-foreground mb-4 capitalize">
              {selectedDetail.type} Record Detail
            </h3>

            <div className="space-y-3 text-sm font-sans border-t border-border pt-4">
              {Object.entries(selectedDetail.data).map(([key, val]) => (
                <div key={key} className="flex justify-between gap-4 py-1 border-b border-border/50 text-xs">
                  <span className="font-mono text-muted-foreground uppercase">{key}:</span>
                  <span className="font-medium text-foreground text-right max-w-[280px] break-words">
                    {String(val)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <Button size="sm" onClick={() => setSelectedDetail(null)} className="rounded-full">
                Close Detail
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
