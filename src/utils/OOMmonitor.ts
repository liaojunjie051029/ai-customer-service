export function getMemoryInfo() {
  const mem = process.memoryUsage();
  return {
    rss: Number((mem.rss / 1024 / 1024).toFixed(2)), //Resident Set Size，常驻物理内存 整个 Node 进程向操作系统拿到的**实际物理内存**（V8 堆 + Buffer + C++ 内部内存 + 代码、栈等全部）。相当于任务管理器看到该 node 进程占用内存。
    heapTotal: Number((mem.heapTotal / 1024 / 1024).toFixed(2)), //V8 已申请的堆总内存 V8 向操作系统**已经申请到手**的 JS 堆内存，不是全部在用。会动态扩容；GC 之后不会立刻还给操作系统，所以数值不会马上变小。
    heapUsed: Number((mem.heapUsed / 1024 / 1024).toFixed(2)), //V8 堆实际已使用内存 **JS 对象真正占用的内存**。业务写的对象、数组、类实例全部在这里。GC 回收后这个值会下降。
    external: Number((mem.external / 1024 / 1024).toFixed(2)), //V8 管理的 C++ 层外部内存 `Buffer`、`ArrayBuffer`、大 TypedArray 这类不在 JS 堆内，但是由 V8 统计的 C++ 内存。大文件处理、上传下载时这个数值会暴涨。
  };
}
