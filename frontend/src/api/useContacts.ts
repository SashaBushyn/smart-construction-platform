import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createProjectContact,
  deleteProjectContact,
  listProjectContacts,
  updateProjectContact,
  type ProjectContactInput,
} from "./contacts";

const contactsKey = (projectId: number) => ["project-contacts", projectId] as const;

export function useProjectContacts(projectId: number) {
  return useQuery({
    queryKey: contactsKey(projectId),
    queryFn: () => listProjectContacts(projectId),
  });
}

export function useCreateProjectContact(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProjectContactInput) => createProjectContact(projectId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contactsKey(projectId) }),
  });
}

export function useUpdateProjectContact(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, input }: { contactId: number; input: ProjectContactInput }) =>
      updateProjectContact(projectId, contactId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contactsKey(projectId) }),
  });
}

export function useDeleteProjectContact(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (contactId: number) => deleteProjectContact(projectId, contactId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contactsKey(projectId) }),
  });
}
