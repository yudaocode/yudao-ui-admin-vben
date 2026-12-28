interface TreeConfigOptions {
  // 子属性的名称，默认为'children'
  childProps: string;
}

interface TreeNode {
  [key: string]: any;
  children?: TreeNode[];
}

/**
 * @zh_CN 遍历树形结构，并返回所有节点中指定的值。
 * @param tree 树形结构数组
 * @param getValue 获取节点值的函数
 * @param options 作为子节点数组的可选属性名称。
 * @returns 所有节点中指定的值的数组
 */
function traverseTreeValues<T, V>(
  tree: T[],
  getValue: (node: T) => V,
  options?: TreeConfigOptions,
): V[] {
  const result: V[] = [];
  const { childProps } = options || {
    childProps: 'children',
  };

  const dfs = (treeNode: T) => {
    const value = getValue(treeNode);
    result.push(value);
    const children = (treeNode as Record<string, any>)?.[childProps];
    if (!children) {
      return;
    }
    if (children.length > 0) {
      for (const child of children) {
        dfs(child);
      }
    }
  };

  for (const treeNode of tree) {
    dfs(treeNode);
  }
  return result.filter(Boolean);
}

/**
 * @zh_CN 从包含半选祖先的值中还原完整选中的树节点值。
 * @param tree 树形结构数组
 * @param values 已选节点与半选祖先的值
 * @param getValue 获取节点值的函数
 * @param options 作为子节点数组的可选属性名称
 * @returns 完整选中的节点值数组
 */
function getTreeCheckedValues<T, V>(
  tree: T[],
  values: readonly V[],
  getValue: (node: T) => V,
  options?: TreeConfigOptions,
): V[] {
  const selectedValues = new Set(values);
  const checkedValues = new Set<V>();
  const { childProps } = options || {
    childProps: 'children',
  };

  const dfs = (
    treeNode: T,
  ): { hasSelectedValue: boolean; isChecked: boolean } => {
    const value = getValue(treeNode);
    const children = (treeNode as Record<string, any>)?.[childProps];
    const childStates = Array.isArray(children)
      ? children.map((child) => dfs(child))
      : [];
    const hasSelectedDescendant = childStates.some(
      (state) => state.hasSelectedValue,
    );
    const areChildrenChecked = childStates.every((state) => state.isChecked);
    const isSelected = selectedValues.has(value);
    const isChecked =
      (childStates.length > 0 && areChildrenChecked) ||
      (isSelected && !hasSelectedDescendant);
    if (isChecked) {
      checkedValues.add(value);
    }
    return {
      hasSelectedValue: isSelected || hasSelectedDescendant,
      isChecked,
    };
  };

  for (const treeNode of tree) {
    dfs(treeNode);
  }
  // 先保留输入值中已知（在树内）的选中项，再追加由子节点全选推导出的父节点。
  const result = [...new Set(values)].filter((value) =>
    checkedValues.has(value),
  );
  const resultSet = new Set(result);
  for (const value of checkedValues) {
    if (!resultSet.has(value)) {
      resultSet.add(value);
      result.push(value);
    }
  }
  return result;
}

/**
 * @zh_CN 为已选树节点补齐所有祖先节点的值。
 * @param tree 树形结构数组
 * @param values 已选节点的值
 * @param getValue 获取节点值的函数
 * @param options 作为子节点数组的可选属性名称
 * @returns 已选节点与其祖先节点的去重值数组
 */
function getTreeValuesWithAncestors<T, V>(
  tree: T[],
  values: readonly V[],
  getValue: (node: T) => V,
  options?: TreeConfigOptions,
): V[] {
  const result = [...new Set(values)];
  const resultSet = new Set(result);
  const { childProps } = options || {
    childProps: 'children',
  };

  const dfs = (treeNode: T, ancestors: V[]) => {
    const value = getValue(treeNode);
    if (resultSet.has(value)) {
      for (const ancestor of ancestors) {
        if (!resultSet.has(ancestor)) {
          resultSet.add(ancestor);
          result.push(ancestor);
        }
      }
    }

    const children = (treeNode as Record<string, any>)?.[childProps];
    if (!Array.isArray(children)) {
      return;
    }
    for (const child of children) {
      dfs(child, [...ancestors, value]);
    }
  };

  for (const treeNode of tree) {
    dfs(treeNode, []);
  }
  return result;
}

/**
 * 根据条件过滤给定树结构的节点，并以原有顺序返回所有匹配节点的数组。
 *
 * 该函数是纯函数：不会把过滤后的结果写回传入的树（源数据不被修改）。
 * 否则第二次用不同条件过滤同一棵树时（例如切换用户角色后重新生成路由），
 * 上一次被过滤掉的子节点将永久丢失。
 *
 * 引用语义：只有当子节点序列真的发生变化时，命中的分支节点才会被浅拷贝；
 * 子节点未发生变化（或节点没有子节点）时，仍按引用返回原节点，
 * 因此按引用缓存或比较节点的调用方，其行为保持不变。
 *
 * @param tree 要过滤的树结构的根节点数组。
 * @param filter 用于匹配每个节点的条件。
 * @param options 作为子节点数组的可选属性名称。
 * @returns 包含所有匹配节点的数组。
 */
function filterTree<T extends Record<string, any>>(
  tree: T[],
  filter: (node: T) => boolean,
  options?: TreeConfigOptions,
): T[] {
  const { childProps } = options || {
    childProps: 'children',
  };

  const _filterTree = (nodes: T[]): T[] => {
    const result: T[] = [];

    for (const node of nodes) {
      if (!filter(node)) {
        continue;
      }

      const children = (node as Record<string, any>)[childProps];

      if (!children) {
        result.push(node);
        continue;
      }

      const filteredChildren = _filterTree(children);

      // 子节点序列没有变化时按引用返回原节点，保持原有的引用语义；
      // 只有确实需要替换子节点时才复制节点，避免污染源数据
      const childrenUnchanged =
        filteredChildren.length === children.length &&
        filteredChildren.every((child, index) => child === children[index]);

      result.push(
        childrenUnchanged ? node : { ...node, [childProps]: filteredChildren },
      );
    }

    return result;
  };

  return _filterTree(tree);
}

/**
 * 根据条件重新映射给定树结构的节
 * @param tree 要过滤的树结构的根节点数组。
 * @param mapper 用于map每个节点的条件。
 * @param options 作为子节点数组的可选属性名称。
 */
function mapTree<T, V extends Record<string, any>>(
  tree: T[],
  mapper: (node: T, parent: null | V) => V,
  options?: TreeConfigOptions,
  parent: null | V = null,
): V[] {
  const { childProps } = options || {
    childProps: 'children',
  };
  return tree.map((node) => {
    const mapperNode: Record<string, any> = mapper(node, parent);
    if (mapperNode[childProps]) {
      mapperNode[childProps] = mapTree(
        mapperNode[childProps],
        mapper,
        options,
        mapperNode as V,
      );
    }
    return mapperNode as V;
  });
}

/**
 * 构造树型结构数据
 *
 * @param {*} data 数据源
 * @param {*} id id字段 默认 'id'
 * @param {*} parentId 父节点字段 默认 'parentId'
 * @param {*} children 孩子节点字段 默认 'children'
 */
function handleTree<T>(
  data: T[],
  id?: string,
  parentId?: string,
  children?: string,
): T[];
function handleTree(
  data: TreeNode[],
  id: string = 'id',
  parentId: string = 'parentId',
  children: string = 'children',
): TreeNode[] {
  if (!Array.isArray(data)) {
    console.warn('data must be an array');
    return [];
  }
  const config = {
    id,
    parentId,
    childrenList: children,
  };
  const childrenListMap: Record<number | string, TreeNode[]> = {};
  const nodeIds: Record<number | string, TreeNode> = {};
  const tree: TreeNode[] = [];

  // 1. 数据预处理
  // 1.1 第一次遍历，生成 childrenListMap 和 nodeIds 映射
  for (const d of data) {
    const pId = d[config.parentId];
    if (childrenListMap[pId] === undefined) {
      childrenListMap[pId] = [];
    }
    nodeIds[d[config.id]] = d;
    childrenListMap[pId].push(d);
  }
  // 1.2 第二次遍历，找出根节点
  for (const d of data) {
    const pId = d[config.parentId];
    if (nodeIds[pId] === undefined) {
      tree.push(d);
    }
  }

  // 2. 构建树结：递归构建子节点
  const adaptToChildrenList = (node: TreeNode): void => {
    // 叶子节点写入 undefined，清掉上次构树留下的 children
    node[config.childrenList] = childrenListMap[node[config.id]];
    if (node[config.childrenList]) {
      // 递归处理子节点
      for (const child of node[config.childrenList]) {
        adaptToChildrenList(child);
      }
    }
  };

  // 3. 从根节点开始构建完整树
  for (const rootNode of tree) {
    adaptToChildrenList(rootNode);
  }

  return tree;
}

/**
 * 获取节点的完整结构
 * @param tree 树数据
 * @param nodeId 节点 id
 */
function treeToString(tree: any[], nodeId: number | string) {
  if (tree === undefined || !Array.isArray(tree) || tree.length === 0) {
    console.warn('tree must be an array');
    return '';
  }
  // 校验是否是一级节点
  const node = tree.find((item) => item.id === nodeId);
  if (node !== undefined) {
    return node.name;
  }
  let str = '';

  function performAThoroughValidation(arr: any[]) {
    if (arr === undefined || !Array.isArray(arr) || arr.length === 0) {
      return false;
    }
    for (const item of arr) {
      if (item.id === nodeId) {
        str += ` / ${item.name}`;
        return true;
      } else if (item.children !== undefined && item.children.length > 0) {
        // 记录进入分支前的路径，分支未命中时回溯
        const prevStr = str;
        str += ` / ${item.name}`;
        if (performAThoroughValidation(item.children)) {
          return true;
        }
        str = prevStr;
      }
    }
    return false;
  }

  for (const item of tree) {
    str = `${item.name}`;
    if (performAThoroughValidation(item.children)) {
      return str;
    }
  }
  // 未找到节点
  return '';
}

/**
 * 对树形结构数据进行递归排序
 * @param treeData - 树形数据数组
 * @param sortFunction - 排序函数，用于定义排序规则
 * @param options - 配置选项，包括子节点属性名
 * @returns 排序后的树形数据
 */
function sortTree<T extends Record<string, any>>(
  treeData: T[],
  sortFunction: (a: T, b: T) => number,
  options?: TreeConfigOptions,
): T[] {
  const { childProps } = options || {
    childProps: 'children',
  };

  return treeData.toSorted(sortFunction).map((item) => {
    const children = item[childProps];
    if (children && Array.isArray(children) && children.length > 0) {
      return {
        ...item,
        [childProps]: sortTree(children, sortFunction, options),
      };
    }
    return item;
  });
}

export {
  filterTree,
  getTreeCheckedValues,
  getTreeValuesWithAncestors,
  handleTree,
  mapTree,
  sortTree,
  traverseTreeValues,
  treeToString,
};
