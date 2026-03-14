import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Plus, RefreshCw, Save, ShieldCheck, UserCog, Users } from 'lucide-react';
import { adminAPI } from '../../api/axios';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';
import { cn } from '../../utils/cn';

const COPY = {
  ru: {
    badge: 'Супер админ',
    title: 'Управление аккаунтами',
    subtitle: 'Создание и редактирование пользовательских, админских и супер-админских аккаунтов.',
    envHint: 'Первый супер админ создается из SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD при старте backend.',
    list: 'Список аккаунтов',
    empty: 'Аккаунты пока не найдены.',
    create: 'Создать аккаунт',
    edit: 'Редактировать аккаунт',
    reset: 'Новый аккаунт',
    loading: 'Загрузка...',
    save: 'Сохранить',
    creating: 'Создание...',
    updating: 'Сохранение...',
    email: 'Email',
    fullName: 'Полное имя',
    password: 'Пароль',
    role: 'Роль',
    leaveBlank: 'Оставьте пустым, если пароль менять не нужно',
    refresh: 'Обновить список',
    successCreate: 'Аккаунт создан',
    successUpdate: 'Аккаунт обновлен',
    errorTitle: 'Не удалось выполнить операцию',
    accessNote: 'Текущий интерфейс оставляет эту страницу только супер админу и только ему разрешает менять админские роли.',
    roles: { user: 'Пользователь', admin: 'Админ', super_admin: 'Супер админ' },
  },
  kz: {
    badge: 'Супер админ',
    title: 'Аккаунттарды басқару',
    subtitle: 'Пайдаланушы, админ және супер-админ аккаунттарын құру және өңдеу.',
    envHint: 'Бірінші супер админ backend іске қосылғанда SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD арқылы жасалады.',
    list: 'Аккаунттар тізімі',
    empty: 'Әзірге аккаунттар табылмады.',
    create: 'Аккаунт құру',
    edit: 'Аккаунтты өңдеу',
    reset: 'Жаңа аккаунт',
    loading: 'Жүктелуде...',
    save: 'Сақтау',
    creating: 'Құрылуда...',
    updating: 'Сақталуда...',
    email: 'Email',
    fullName: 'Толық аты',
    password: 'Құпиясөз',
    role: 'Рөл',
    leaveBlank: 'Құпиясөз өзгермесе, бос қалдырыңыз',
    refresh: 'Тізімді жаңарту',
    successCreate: 'Аккаунт құрылды',
    successUpdate: 'Аккаунт жаңартылды',
    errorTitle: 'Операция орындалмады',
    accessNote: 'Бұл бетке тек супер админ кіреді және тек ол әкімші рөлдерін өзгерте алады.',
    roles: { user: 'Пайдаланушы', admin: 'Админ', super_admin: 'Супер админ' },
  },
  en: {
    badge: 'Super admin',
    title: 'Account management',
    subtitle: 'Create and edit user, admin, and super-admin accounts.',
    envHint: 'The first super admin is created from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD on backend startup.',
    list: 'Accounts list',
    empty: 'No accounts found yet.',
    create: 'Create account',
    edit: 'Edit account',
    reset: 'New account',
    loading: 'Loading...',
    save: 'Save',
    creating: 'Creating...',
    updating: 'Saving...',
    email: 'Email',
    fullName: 'Full name',
    password: 'Password',
    role: 'Role',
    leaveBlank: 'Leave blank if the password should stay unchanged',
    refresh: 'Refresh list',
    successCreate: 'Account created',
    successUpdate: 'Account updated',
    errorTitle: 'Operation failed',
    accessNote: 'This page is restricted to the super admin, and only the super admin can change admin-level roles here.',
    roles: { user: 'User', admin: 'Admin', super_admin: 'Super admin' },
  },
};

const emptyForm = { email: '', full_name: '', password: '', role: 'user' };

const UserManagementPage = () => {
  const queryClient = useQueryClient();
  const { language } = useLanguage();
  const { user } = useAuth();
  const copy = COPY[language] || COPY.ru;
  const [selectedUser, setSelectedUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminAPI.getUsers().then((response) => response.data),
  });


  const createMutation = useMutation({
    mutationFn: (payload) => adminAPI.createUser(payload),
    onSuccess: () => {
      setNotice(copy.successCreate);
      setError('');
      setSelectedUser(null);
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (mutationError) => {
      setNotice('');
      setError(mutationError.response?.data?.detail || copy.errorTitle);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => adminAPI.updateUser(id, payload),
    onSuccess: () => {
      setNotice(copy.successUpdate);
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (mutationError) => {
      setNotice('');
      setError(mutationError.response?.data?.detail || copy.errorTitle);
    },
  });

  const users = usersQuery.data || [];
  const isEditing = Boolean(selectedUser);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const roleOptions = useMemo(() => ['user', 'admin', 'super_admin'].map((role) => ({ value: role, label: copy.roles[role] })), [copy.roles]);

  const submitForm = () => {
    setNotice('');
    setError('');
    if (!form.email.trim()) {
      setError(copy.email);
      return;
    }

    if (!isEditing && form.password.trim().length < 8) {
      setError(copy.leaveBlank);
      return;
    }

    const payload = {
      email: form.email.trim().toLowerCase(),
      full_name: form.full_name.trim() || null,
      role: form.role,
    };

    if (form.password.trim()) {
      payload.password = form.password.trim();
    }

    if (isEditing) {
      updateMutation.mutate({ id: selectedUser.id, payload });
      return;
    }

    createMutation.mutate(payload);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-linear-to-br from-slate-950 via-slate-900 to-emerald-900 px-6 py-8 text-white shadow-xl shadow-slate-900/20">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4" />
              {copy.badge}
            </div>
            <h1 className="text-4xl font-bold tracking-tight">{copy.title}</h1>
            <p className="text-sm text-slate-200">{copy.subtitle}</p>
            <p className="text-xs text-slate-300">{copy.envHint}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/10 px-5 py-4 text-sm text-slate-100">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-300">{copy.badge}</div>
            <div className="mt-2 font-semibold">{user?.email}</div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="border-slate-200 p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">{copy.list}</h2>
              <p className="mt-1 text-sm text-slate-500">{users.length}</p>
            </div>
            <button
              type="button"
              onClick={() => usersQuery.refetch()}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw className={cn('h-4 w-4', usersQuery.isFetching && 'animate-spin')} />
              {copy.refresh}
            </button>
          </div>

          <div className="space-y-3">
            {usersQuery.isLoading ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">{copy.loading}</div>
            ) : users.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">{copy.empty}</div>
            ) : (
              users.map((account) => {
                const active = selectedUser?.id === account.id;
                return (
                  <button
                    key={account.id}
                    type="button"
                    onClick={() => { setSelectedUser(account); setForm({ email: account.email || '', full_name: account.full_name || '', password: '', role: account.role || 'user' }); }}
                    className={cn(
                      'flex w-full items-center justify-between gap-4 rounded-3xl border p-4 text-left transition',
                      active ? 'border-emerald-300 bg-emerald-50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-slate-100 p-3 text-slate-700"><Users className="h-4 w-4" /></div>
                        <div>
                          <div className="truncate font-semibold text-slate-900">{account.full_name || account.email}</div>
                          <div className="truncate text-sm text-slate-500">{account.email}</div>
                        </div>
                      </div>
                    </div>
                    <span className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold',
                      account.role === 'super_admin' ? 'bg-rose-50 text-rose-700' : account.role === 'admin' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
                    )}>
                      {copy.roles[account.role]}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="border-slate-200 p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">{isEditing ? copy.edit : copy.create}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedUser?.email || copy.badge}</p>
              </div>
              <button
                type="button"
                onClick={() => { setSelectedUser(null); setForm(emptyForm); setNotice(''); setError(''); }}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
                {copy.reset}
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">{copy.email}</label>
                <input value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">{copy.fullName}</label>
                <input value={form.full_name} onChange={(event) => setForm((prev) => ({ ...prev, full_name: event.target.value }))} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">{copy.password}</label>
                <input type="password" value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900" />
                {isEditing ? <p className="text-xs text-slate-400">{copy.leaveBlank}</p> : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">{copy.role}</label>
                <div className="grid gap-2 md:grid-cols-3">
                  {roleOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, role: option.value }))}
                      className={cn(
                        'rounded-2xl border px-4 py-3 text-sm font-medium transition',
                        form.role === option.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {notice ? <div className="mt-5 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div> : null}
            {error ? <div className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

            <button
              type="button"
              onClick={submitForm}
              disabled={isSubmitting}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isEditing ? copy.updating : copy.creating}
            </button>
          </Card>

          <Card className="border-amber-200 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-start gap-3 text-amber-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-semibold">{copy.badge}</div>
                <p className="mt-2 text-sm leading-6">{copy.envHint}</p>
                <p className="mt-2 text-sm leading-6">{copy.accessNote}</p>
              </div>
            </div>
          </Card>

          <Card className="border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-100 p-3 text-slate-700"><UserCog className="h-5 w-5" /></div>
              <div>
                <div className="font-semibold text-slate-900">ID: {selectedUser?.id || 'new'}</div>
                <div className="text-sm text-slate-500">{selectedUser?.email || form.email || '...'}</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UserManagementPage;

