export interface BreadcrumbItem {
  name: string;
  relativePath: string;
  isLast: boolean;
}

export function buildBreadcrumbs(
  currentRelativePath: string,
  workspaceName: string
): BreadcrumbItem[] {
  if (!currentRelativePath) {
    return [{
      name: workspaceName,
      relativePath: '',
      isLast: true,
    }];
  }

  const parts = currentRelativePath.split(/[\/\\]/).filter(Boolean);
  const breadcrumbs: BreadcrumbItem[] = [];
  
  // Adiciona workspace como primeiro item
  breadcrumbs.push({
    name: workspaceName,
    relativePath: '',
    isLast: parts.length === 0,
  });
  
  let accumulatedPath = '';
  
  parts.forEach((part, index) => {
    accumulatedPath = accumulatedPath ? `${accumulatedPath}/${part}` : part;
    
    breadcrumbs.push({
      name: part,
      relativePath: accumulatedPath,
      isLast: index === parts.length - 1,
    });
  });
  
  return breadcrumbs;
}
