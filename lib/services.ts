export type Service = { id: number; name: string; description: string; photo: string; isPlaceholder: boolean };

type ServiceRow = Omit<Service, "isPlaceholder"> & { is_placeholder: number };

export async function listServices(db: D1Database): Promise<Service[]> {
  const { results } = await db
    .prepare(
      `SELECT id, name, description, photo, (is_placeholder = 1 OR photo LIKE 'stock-%') AS is_placeholder
       FROM services WHERE visible = 1 ORDER BY sort_order, id`,
    )
    .all<ServiceRow>();
  return results.map(({ is_placeholder, ...row }) => ({ ...row, isPlaceholder: is_placeholder === 1 }));
}

export function serviceMessage(name: string): string {
  return `Hi, I am interested in this service: ${name}.`;
}
