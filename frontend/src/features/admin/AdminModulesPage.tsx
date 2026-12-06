import { Award, BarChart3, Dumbbell, ScanLine, Settings, Trophy, Users, Wallet, Wrench } from 'lucide-react';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Card, PageTitle } from '@/components/ui';
import { AdminMenu } from './AdminMenu';

const MODULES = [
  {
    title: 'Operación del gimnasio',
    items: [
      { title: 'Socios', description: 'Usuarios, perfiles y membresías.', path: '/admin/users', Icon: Users },
      { title: 'Ventas sin cuenta', description: 'Registrar socios presenciales, planes y pagos.', path: '/admin/manual-members', Icon: Wallet },
      { title: 'Accesos', description: 'Validar entradas y consultar actividad.', path: '/admin/access', Icon: ScanLine },
      { title: 'Equipos', description: 'Inventario y mantenimiento.', path: '/admin/equipment', Icon: Wrench },
    ],
  },
  {
    title: 'Entrenamiento y comunidad',
    items: [
      { title: 'Rutinas', description: 'Plantillas y asignaciones a atletas.', path: '/admin/routines', Icon: Dumbbell },
      { title: 'Ejercicios', description: 'Catálogo, imágenes y videos.', path: '/admin/exercises', Icon: Dumbbell },
      { title: 'Retos oficiales', description: 'Publicar retos para todo el gimnasio.', path: '/admin/challenges', Icon: Trophy },
      { title: 'Medallas', description: 'Crear y administrar logros globales.', path: '/admin/medals', Icon: Award },
    ],
  },
  {
    title: 'Administración',
    items: [
      { title: 'Resumen y reportes', description: 'Ingresos, asistencia y notas internas.', path: '/admin/overview', Icon: BarChart3 },
      { title: 'Ajustes', description: 'Precios y configuración del gimnasio.', path: '/admin/settings', Icon: Settings },
    ],
  },
];

export default function AdminModulesPage() {
  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Administración por módulos." subtitle="Elige un área para continuar; cada apartado mantiene sus herramientas organizadas." />
      <div className="mt-7 space-y-8">
        {MODULES.map((section) => (
          <section key={section.title}>
            <h2 className="display mb-3 text-[26px]">{section.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {section.items.map(({ title, description, path, Icon }) => (
                <Card key={path} to={path} className="flex min-h-28 items-center gap-4 p-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{title}</span>
                    <span className="mt-1 block text-sm text-muted">{description}</span>
                  </span>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
