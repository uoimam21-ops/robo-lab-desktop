import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */import{W as as,v as is,y as fs,t as ps,u as ms,H as cs,w as ds,b as F,P as Xe,a4 as I,G as hs,B as ve,C as ke,M as us,S as _s,J as gs,a5 as ys,a as bs,a6 as ws,F as xs}from"./OrbitControls-bvEIIdDm.js";import{m as vs}from"./py-editor-xJd9gkNH.js";import"./index-3AuamFDQ.js";import"./index-B5iul0fB.js";const _={avoid:{name:"تجنّب العوائق (LaserScan)",world:"warehouse",files:{"avoider.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist


class Avoider(Node):
    """امشي لقدام، ولو فيه حاجة قريبة قدامك لف."""
    def __init__(self):
        super().__init__('avoider')
        self.declare_parameter('safe_distance', 0.45)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        # الـ LiDAR بيبعت BEST_EFFORT: لازم نسمع بنفس الـ QoS (الجزء 10، الفصل 2)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)

    def on_scan(self, scan):
        n = len(scan.ranges)
        front = [r for i, r in enumerate(scan.ranges) if (i < n // 12 or i > n - n // 12) and scan.range_min < r < scan.range_max]
        d = min(front, default=scan.range_max)
        cmd = Twist()
        if d < self.get_parameter('safe_distance').value:
            cmd.angular.z = 1.2
        else:
            cmd.linear.x = 0.2
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Avoider())
`}},wall:{name:"تتبّع الحيطة (P controller)",world:"corridor",files:{"wall_follower.py":`import math
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist


class WallFollower(Node):
    """امشي والحيطة على يمينك على بعد ثابت.
    شعاعين ليزر (يمين عند -90° وقدّام يمين عند -60°) بيدّوا المسافة للحيطة وزاويتها،
    والـ controller بيصلّح الاتنين: kp للمسافة و ka للزاوية. جرّب ka = 0 وشوف الروبوت بيتمايل إزاي."""
    def __init__(self):
        super().__init__('wall_follower')
        self.declare_parameter('distance', 0.4)
        self.declare_parameter('kp', 2.0)
        self.declare_parameter('ka', 1.5)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)

    def beam(self, scan, deg):
        i = int(round(math.radians(deg % 360) / scan.angle_increment)) % len(scan.ranges)
        r = scan.ranges[i]
        return r if scan.range_min < r < scan.range_max else scan.range_max

    def on_scan(self, scan):
        a, b = self.beam(scan, -90), self.beam(scan, -60)
        front = min(self.beam(scan, d) for d in (-20, -10, 0, 10, 20))
        alpha = math.atan2(a - b * math.cos(math.radians(30)), b * math.sin(math.radians(30)))   # زاوية الحيطة بالنسبة لي
        dist = a * math.cos(alpha)
        p = self.get_parameter
        cmd = Twist()
        if front < 0.45:
            cmd.angular.z = 1.2                                # حيطة قدامي: لف شمال في مكانك
        elif a > 1.2 and b > 1.4:
            cmd.linear.x, cmd.angular.z = 0.12, -0.6           # مفيش حيطة يمين: لف يمين لحد ما تلاقيها
        else:
            cmd.linear.x = 0.18
            cmd.angular.z = max(-1.5, min(1.5, p('kp').value * (p('distance').value - dist) + p('ka').value * alpha))
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(WallFollower())
`}},goal:{name:"روح للهدف بالـ odometry",world:"empty",files:{"go_to_goal.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist


class GoToGoal(Node):
    """روح لنقطة (x, y) بالنظر لـ /odom. افتح RViz: الـ odometry فاكرة إنها وصلت، والحقيقة؟"""
    def __init__(self):
        super().__init__('go_to_goal')
        self.goals = [(4.5, 1.0), (4.5, 4.5), (1.0, 4.5), (1.0, 1.0)]
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)

    def on_odom(self, m):
        if not self.goals:
            self.pub.publish(Twist()); return
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w)
        gx, gy = self.goals[0]
        d = math.hypot(gx - p.x, gy - p.y)
        if d < 0.05:
            self.get_logger().info(f'reached ({gx}, {gy})'); self.goals.pop(0); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd = Twist()
        cmd.linear.x = min(0.22, 0.8 * d) if abs(e) < 0.3 else 0.0
        cmd.angular.z = max(-2.0, min(2.0, 3.0 * e))
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(GoToGoal())
`}},line:{name:"متتبّع الخط",world:"line",files:{"line_follower.py":`import rclpy
from rclpy.node import Node
from std_msgs.msg import UInt8MultiArray
from geometry_msgs.msg import Twist


class LineFollower(Node):
    """3 حساسات تحت الروبوت: [شمال، نص، يمين]، 1 = شايف الخط الأسود."""
    def __init__(self):
        super().__init__('line_follower')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(UInt8MultiArray, '/line_sensors', self.on_line, 10)
        self.last = 0.0

    def on_line(self, m):
        left, mid, right = m.data
        cmd = Twist()
        cmd.linear.x = 0.12
        if left and not right: self.last = 1.6
        elif right and not left: self.last = -1.6
        elif mid: self.last = 0.0
        cmd.angular.z = self.last                      # لو ضاع الخط: افتكر آخر اتجاه
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(LineFollower())
`}},team:{name:"أكتر من node: مسار و Marker و TF",world:"warehouse",files:{"avoider.py":null,"path_and_markers.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped, Point
from visualization_msgs.msg import Marker


class Mapper(Node):
    """بيرسم في RViz: المسار اللي الـ odometry فاكراه، ونقط الليزر الأقرب من 0.5 م كـ Marker أحمر."""
    def __init__(self):
        super().__init__('path_and_markers')
        self.path = Path(); self.path.header.frame_id = 'odom'
        self.p_path = self.create_publisher(Path, '/odom_path', 10)
        self.p_mark = self.create_publisher(Marker, '/near_obstacles', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.pose = None

    def on_odom(self, m):
        self.pose = m.pose.pose
        ps = PoseStamped(); ps.header = m.header; ps.pose = m.pose.pose
        self.path.poses.append(ps); self.p_path.publish(self.path)

    def on_scan(self, s):
        import math
        if self.pose is None: return
        q = self.pose.orientation; th = 2 * math.atan2(q.z, q.w)
        mk = Marker(); mk.header.frame_id = 'odom'; mk.ns = 'near'; mk.id = 0; mk.type = Marker.POINTS
        mk.scale.x = mk.scale.y = 0.05; mk.color.r = 1.0; mk.color.a = 1.0
        for i, r in enumerate(s.ranges):
            if s.range_min < r < 0.5:
                a = th + s.angle_min + i * s.angle_increment
                mk.points.append(Point(x=self.pose.position.x + r * math.cos(a), y=self.pose.position.y + r * math.sin(a)))
        self.p_mark.publish(mk)


rclpy.init()
rclpy.spin(Mapper())
`}},teleop:{name:"سوق بنفسك (teleop) واتعلم ros2",world:"maze",files:{"monitor.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import Range
from std_msgs.msg import Bool


class Monitor(Node):
    """سوق بالأسهم أو W A S D. الـ node دي بتحذّرك لو قرّبت من حيطة أو خبطت."""
    def __init__(self):
        super().__init__('monitor')
        self.create_subscription(Range, '/range', self.on_range, qos_profile_sensor_data)
        self.create_subscription(Bool, '/bumper', self.on_bump, 10)
        self.warned = 0.0

    def on_range(self, m):
        now = self.get_clock().now().nanoseconds / 1e9
        if m.range < 0.25 and now - self.warned > 2:
            self.warned = now; self.get_logger().warn(f'حيطة قدامك على بعد {m.range:.2f} م')

    def on_bump(self, m):
        if m.data: self.get_logger().error('خبطت!')


rclpy.init()
rclpy.spin(Monitor())
`}}};_.team.files["avoider.py"]=_.avoid.files["avoider.py"];_.pid={name:"PID: اقف على بعد 50 سم من الحيطة",world:"empty",plots:["/distance_error.data","/cmd_vel.linear.x"],files:{"pid_stop.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist
from std_msgs.msg import Float64


class PidStop(Node):
    """امشي لقدام واقف على بعد 50 سم بالظبط من الحيطة اللي قدامك.
    افتح rqt_plot وشوف /distance_error بينزل لصفر.
    جرّب في التيرمنال:  ros2 param set /pid_stop kd 0.0   (من غير D: الروبوت بيتأرجح)
                        ros2 param set /pid_stop ki 0.0   (من غير I: بيقف قبل الهدف بشوية)"""
    def __init__(self):
        super().__init__('pid_stop')
        for name, value in (('target', 0.5), ('kp', 1.2), ('ki', 0.3), ('kd', 0.4)):
            self.declare_parameter(name, value)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.err_pub = self.create_publisher(Float64, '/distance_error', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.integral, self.last_err, self.last_t = 0.0, None, None

    def on_scan(self, scan):
        n = len(scan.ranges)
        front = [r for i, r in enumerate(scan.ranges) if (i < 6 or i > n - 6) and scan.range_min < r < scan.range_max]
        t = self.get_clock().now().nanoseconds / 1e9
        err = min(front, default=scan.range_max) - self.get_parameter('target').value   # موجب = لسه بعيد
        dt = 0.2 if self.last_t is None else max(1e-3, t - self.last_t)
        self.integral = max(-0.5, min(0.5, self.integral + err * dt))   # anti-windup: الـ I ليه حد
        deriv = 0.0 if self.last_err is None else (err - self.last_err) / dt
        p = self.get_parameter
        v = p('kp').value * err + p('ki').value * self.integral + p('kd').value * deriv
        cmd = Twist(); cmd.linear.x = max(-0.15, min(0.22, v))          # حدود سرعة الروبوت
        self.pub.publish(cmd)
        self.err_pub.publish(Float64(data=err))
        self.last_err, self.last_t = err, t


rclpy.init()
rclpy.spin(PidStop())
`}};_.safety={name:"فرامل طوارئ: node أمان بين السواق والعجل",world:"warehouse",files:{"reckless_driver.py":`import random
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist


class RecklessDriver(Node):
    """سوّاق متهوّر: بيمشي بسرعة ويلف عشوائي، ومش بيبص قدامه خالص.
    لاحظ إنه بينشر على /cmd_vel_raw مش /cmd_vel: الأوامر بتعدّي على node الأمان الأول."""
    def __init__(self):
        super().__init__('reckless_driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel_raw', 10)
        self.rng = random.Random(7)
        self.turn = 0.0
        self.create_timer(0.1, self.tick)
        self.create_timer(2.0, self.new_turn)

    def new_turn(self):
        self.turn = self.rng.choice([0.0, 0.0, 0.8, -0.8])

    def tick(self):
        cmd = Twist(); cmd.linear.x = 0.22; cmd.angular.z = self.turn
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(RecklessDriver())
`,"safety_brake.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist


class SafetyBrake(Node):
    """بتاخد أوامر السوّاق من /cmd_vel_raw، وبتبعتها للعجل على /cmd_vel بعد ما تتأكد إنها آمنة:
    - حاجة أقرب من 'stop' قدامك: السرعة لقدام = صفر (واللف مسموح عشان تخرج)
    - أقرب من 'slow': السرعة بتقل بالتدريج
    - السوّاق سكت أكتر من نص ثانية: وقّف (watchdog، الجزء 10 الفصل 8)
    جرّب: ros2 param set /safety_brake stop 0.0  وشوف الروبوت بيخبط."""
    def __init__(self):
        super().__init__('safety_brake')
        self.declare_parameter('stop', 0.30)
        self.declare_parameter('slow', 0.80)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Twist, '/cmd_vel_raw', self.on_cmd, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.front, self.last_cmd_t, self.braking = 9.9, None, False
        self.create_timer(0.1, self.watchdog)

    def on_scan(self, scan):
        n = len(scan.ranges)
        near = [r for i, r in enumerate(scan.ranges) if (i < n // 10 or i > n - n // 10) and scan.range_min < r < scan.range_max]
        self.front = min(near, default=scan.range_max)

    def on_cmd(self, cmd):
        self.last_cmd_t = self.get_clock().now()
        stop, slow = self.get_parameter('stop').value, self.get_parameter('slow').value
        if cmd.linear.x > 0 and self.front < slow:
            k = max(0.0, (self.front - stop) / max(1e-6, slow - stop))
            cmd.linear.x *= k
            if k == 0.0:
                cmd.angular.z = 1.0                      # اللف في المكان مسموح: خليه يخرج
                if not self.braking:
                    self.get_logger().warn(f'فرامل! حاجة على بعد {self.front:.2f} م')
            self.braking = k == 0.0
        self.pub.publish(cmd)

    def watchdog(self):
        if self.last_cmd_t and (self.get_clock().now() - self.last_cmd_t).nanoseconds > 5e8:
            self.pub.publish(Twist())


rclpy.init()
rclpy.spin(SafetyBrake())
`}};_.patrol={name:"دورية على نقط في المخزن",world:"warehouse",files:{"patrol.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# الممرات بين الأرفف (بالمتر، من ركن المخزن). عدّلها وارسم دوريتك
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Patrol(Node):
    """لف على النقط بالترتيب، واستنى ثانية عند كل واحدة، وابدأ تاني.
    بيستخدم /odom بس: افتح RViz وعلّم Ground truth، وشوف الـ odometry بتبعد عن الحقيقة شوية بشوية.
    في آخر اللفة الأولى ممكن يحك في رف: ده الـ drift، وحله الخريطة (SLAM، الجزء 14)."""
    def __init__(self):
        super().__init__('patrol')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i, self.wait_until, self.laps = 0, 0.0, 0

    def on_odom(self, m):
        now = self.get_clock().now().nanoseconds / 1e9
        cmd = Twist()
        if now < self.wait_until:
            self.pub.publish(cmd); return
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w)
        gx, gy = WAYPOINTS[self.i]
        d = math.hypot(gx - p.x, gy - p.y)
        if d < 0.08:
            self.get_logger().info(f'نقطة {self.i + 1} ({gx}, {gy}) ✓')
            self.i = (self.i + 1) % len(WAYPOINTS)
            if self.i == 0:
                self.laps += 1; self.get_logger().info(f'خلصت لفة {self.laps}')
            self.wait_until = now + 1.0
            self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e))
        cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0     # لف الأول، وبعدين امشي
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Patrol())
`}};_.action={name:"Action: «روح لنقطة» بـ feedback وإلغاء",world:"empty",files:{"goto_server.py":`import math
import time
import rclpy
from rclpy.node import Node
from rclpy.action import ActionServer, CancelResponse
from nav2_msgs.action import NavigateToPose
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist


class GoToServer(Node):
    """Action server بنفس واجهة Nav2 (NavigateToPose): ياخد نقطة، ويسوق لها،
    ويبعت feedback بالمسافة الباقية كل 0.2 ثانية، ويقبل الإلغاء."""
    def __init__(self):
        super().__init__('goto_server')
        self.pose = None
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        ActionServer(self, NavigateToPose, 'navigate_to_pose', self.execute,
                     cancel_callback=lambda goal: CancelResponse.ACCEPT)

    def on_odom(self, m):
        self.pose = m.pose.pose

    def execute(self, goal_handle):
        gx, gy = goal_handle.request.pose.pose.position.x, goal_handle.request.pose.pose.position.y
        self.get_logger().info(f'هدف جديد: ({gx:.1f}, {gy:.1f})')
        t0 = time.time()
        while True:
            if goal_handle.is_cancel_requested:
                self.pub.publish(Twist()); goal_handle.canceled()
                self.get_logger().warn('اتلغى'); return NavigateToPose.Result()
            p, q = self.pose.position, self.pose.orientation
            th = 2 * math.atan2(q.z, q.w); d = math.hypot(gx - p.x, gy - p.y)
            if d < 0.05:
                break
            e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
            cmd = Twist(); cmd.angular.z = max(-2.0, min(2.0, 3.0 * e))
            cmd.linear.x = min(0.22, 0.8 * d) if abs(e) < 0.3 else 0.0
            self.pub.publish(cmd)
            fb = NavigateToPose.Feedback(); fb.distance_remaining = d; fb.navigation_time = time.time() - t0
            goal_handle.publish_feedback(fb)
            time.sleep(0.2)                           # الدنيا بتكمل وإحنا مستنيين
        self.pub.publish(Twist()); goal_handle.succeed()
        return NavigateToPose.Result()


rclpy.init()
rclpy.spin(GoToServer())
`,"mission.py":`import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from nav2_msgs.action import NavigateToPose

STATUS = {4: 'وصل ✓', 5: 'اتلغى ✗', 6: 'فشل'}


class Mission(Node):
    """بيبعت 3 أهداف ورا بعض. التاني بيتلغي بعد 3 ثواني عشان تشوف الإلغاء.
    جرّب في التيرمنال: ros2 action list"""
    def __init__(self):
        super().__init__('mission')
        self.client = ActionClient(self, NavigateToPose, 'navigate_to_pose')
        self.goals = [(4.5, 1.0), (4.5, 4.5), (1.0, 4.5)]
        self.i, self.last_print = 0, -1.0
        self.create_timer(1.0, self.start)            # استنى الـ server يظهر

    def start(self):
        if self.i == 0 and self.client.server_is_ready() and not hasattr(self, 'started'):
            self.started = True; self.send_next()

    def send_next(self):
        if self.i >= len(self.goals):
            self.get_logger().info('المهمة خلصت'); return
        g = NavigateToPose.Goal()
        g.pose.header.frame_id = 'odom'
        g.pose.pose.position.x, g.pose.pose.position.y = self.goals[self.i]
        self.client.send_goal_async(g, feedback_callback=self.on_feedback).add_done_callback(self.on_accepted)

    def on_accepted(self, future):
        self.handle = future.result()
        self.handle.get_result_async().add_done_callback(self.on_result)
        if self.i == 1:                                # الهدف التاني: الغيه بعد 3 ثواني
            self.cancel_timer = self.create_timer(3.0, self.cancel_now)

    def cancel_now(self):
        self.cancel_timer.cancel()
        self.get_logger().warn('بلغي الهدف التاني…')
        self.handle.cancel_goal_async()

    def on_feedback(self, msg):
        t = msg.feedback.navigation_time
        if t - self.last_print >= 1.0:
            self.last_print = t
            self.get_logger().info(f'هدف {self.i + 1}: باقي {msg.feedback.distance_remaining:.2f} م')

    def on_result(self, future):
        self.get_logger().info(f'هدف {self.i + 1}: {STATUS.get(future.result().status, future.result().status)}')
        self.i += 1; self.last_print = -1.0
        self.send_next()


rclpy.init()
rclpy.spin(Mission())
`}};_.mecanum={name:"Mecanum: امشي جنب ومايل ولف حوالين نقطة",world:"empty",robot:"mecanum",plots:["/odom.twist.twist.linear.x","/odom.twist.twist.linear.y"],files:{"mecanum_moves.py":`import math
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry

LX, LY = 0.10, 0.12            # نص طول ونص عرض الشاسيه (م)
V = 0.25                       # السرعة (م/ث)
R = 0.8                        # نص قطر الدايرة في المرحلة الأخيرة

# (الاسم، vx، vy، ω، المدة بالثواني) — vx لقدام، vy لشمال، والاتجاه (yaw) ثابت إلا في الدايرة
PLAN = [('قدام متر', V, 0, 0, 4), ('شمال متر (جنب!)', 0, V, 0, 4), ('ورا متر', -V, 0, 0, 4), ('يمين متر', 0, -V, 0, 4),
        ('مايل 45°', V * 0.7071, V * 0.7071, 0, 6),
        ('لف حوالين نقطة وانت باصص لها', 0, V, -V / R, 2 * math.pi * R / V)]


def wheels(vx, vy, w):
    k = LX + LY
    return [vx - vy - k * w, vx + vy + k * w, vx + vy - k * w, vx - vy + k * w]   # FL FR RL RR


class Mecanum(Node):
    def __init__(self):
        super().__init__('mecanum_moves')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.pose = (0.0, 0.0, 0.0); self.i = -1; self.t0 = 0.0
        self.create_timer(0.05, self.tick)

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def tick(self):
        now = self.get_clock().now().nanoseconds / 1e9
        if self.i >= len(PLAN):
            self.pub.publish(Twist()); return
        if self.i < 0 or now - self.t0 >= PLAN[self.i][4]:
            x, y, th = self.pose
            if self.i >= 0:
                self.get_logger().info(f'  خلص: x={x:.2f} y={y:.2f} yaw={math.degrees(th):.0f}°')
            self.i += 1; self.t0 = now
            if self.i >= len(PLAN):
                self.pub.publish(Twist()); self.get_logger().info('خلصت الخطة: افتح RViz وقارن الـ odometry بالحقيقة'); return
            name, vx, vy, w, _ = PLAN[self.i]
            fl, fr, rl, rr = wheels(vx, vy, w)
            self.get_logger().info(f'{name}: العجل FL {fl:+.2f}  FR {fr:+.2f}  RL {rl:+.2f}  RR {rr:+.2f} m/s')
        _, vx, vy, w, _ = PLAN[self.i]
        cmd = Twist(); cmd.linear.x, cmd.linear.y, cmd.angular.z = float(vx), float(vy), float(w)
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Mecanum())
`}};_.ekf={name:"EKF: odometry + gyro + LiDAR على خريطة معروفة",world:"empty",plots:["/ekf/error.data","/odom_error.data"],files:{"ekf_localizer.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry, Path
from sensor_msgs.msg import Imu, LaserScan
from geometry_msgs.msg import Twist, PoseStamped
from std_msgs.msg import Float64
from rclpy.qos import qos_profile_sensor_data

ROOM = 6.0                       # الأوضة 6 × 6 متر: الخريطة المعروفة (4 حيطان)
LIDAR_X = -0.032                 # الليدار ورا مركز الروبوت بـ 3.2 سم
BEAMS = range(0, 360, 30)        # هنستخدم 12 شعاع بس من الـ 360
GOALS = [(4.5, 1.5), (4.5, 4.5), (1.5, 4.5), (1.5, 1.5)] * 2


def ray_to_walls(ox, oy, a):
    """المسافة من (ox, oy) في اتجاه a لحد أقرب حيطة في الأوضة."""
    c, s, best = math.cos(a), math.sin(a), 99.0
    if c > 1e-9: best = min(best, (ROOM - ox) / c)
    if c < -1e-9: best = min(best, -ox / c)
    if s > 1e-9: best = min(best, (ROOM - oy) / s)
    if s < -1e-9: best = min(best, -oy / s)
    return best


class EKF(Node):
    """الحالة X = (x, y, θ). التوقع: من سرعة العجل والـ gyro. التصحيح: كل شعاع ليزر = مسافة لحيطة معروفة."""
    def __init__(self):
        super().__init__('ekf_localizer')
        self.X = None; self.P = np.diag([0.01, 0.01, 0.01])
        self.v = 0.0; self.w = 0.0; self.t = None; self.truth = None; self.odom = None; self.g = 0
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)   # الليدار BEST_EFFORT
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)   # للمقارنة بس
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10)
        self.path_pub = self.create_publisher(Path, '/ekf/path', 10)
        self.e_ekf = self.create_publisher(Float64, '/ekf/error', 10); self.e_odom = self.create_publisher(Float64, '/odom_error', 10)
        self.path = Path(); self.path.header.frame_id = 'odom'
        self.create_timer(0.05, self.predict)
        self.create_timer(1.0, self.report)
        self.t0 = self.get_clock().now().nanoseconds / 1e9

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.odom = (p.x, p.y)
        self.v = m.twist.twist.linear.x                       # السرعة من العجل
        if self.X is None: self.X = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])   # البداية معروفة

    def on_imu(self, m): self.w = m.angular_velocity.z      # اللف من الـ gyro (أدق من فرق العجلتين)
    def on_truth(self, m): self.truth = (m.pose.pose.position.x, m.pose.pose.position.y)

    def predict(self):
        if self.X is None: return
        now = self.get_clock().now().nanoseconds / 1e9; dt = 0.05 if self.t is None else now - self.t; self.t = now
        x, y, th = self.X; v, w = self.v, self.w
        self.X = np.array([x + v * dt * math.cos(th), y + v * dt * math.sin(th), th + w * dt])
        F = np.array([[1, 0, -v * dt * math.sin(th)], [0, 1, v * dt * math.cos(th)], [0, 0, 1]])
        Q = np.diag([(0.05 * v * dt) ** 2 + 1e-6, (0.05 * v * dt) ** 2 + 1e-6, (0.02 * dt) ** 2 + 1e-7])
        self.P = F @ self.P @ F.T + Q
        self.drive()

    def h(self, X, a):                                         # المسافة اللي المفروض الليزر يقيسها
        ox, oy = X[0] + LIDAR_X * math.cos(X[2]), X[1] + LIDAR_X * math.sin(X[2])
        return ray_to_walls(ox, oy, X[2] + a)

    def on_scan(self, m):
        if self.X is None: return
        used = 0
        for deg in BEAMS:
            i = int(round(math.radians(deg) / m.angle_increment)) % len(m.ranges); z = m.ranges[i]
            if not math.isfinite(z): continue                  # أبعد من مدى الليدار
            a = m.angle_min + i * m.angle_increment
            zhat = self.h(self.X, a)
            H = np.array([(self.h(self.X + d, a) - zhat) / 1e-4 for d in np.eye(3) * 1e-4])   # Jacobian بالأرقام
            S = H @ self.P @ H + 0.03 ** 2
            if (z - zhat) ** 2 / S > 9: continue               # gating: قياس غريب (حاجة مش على الخريطة)
            K = self.P @ H / S
            self.X = self.X + K * (z - zhat); self.P = (np.eye(3) - np.outer(K, H)) @ self.P; used += 1
        self.g += used

    def drive(self):
        if not GOALS: self.cmd.publish(Twist()); return
        gx, gy = GOALS[0]; x, y, th = self.X; d = math.hypot(gx - x, gy - y)
        if d < 0.1: GOALS.pop(0); return
        e = (math.atan2(gy - y, gx - x) - th + math.pi) % (2 * math.pi) - math.pi
        c = Twist(); c.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.4 else 0.0; c.angular.z = max(-1.5, min(1.5, 2.5 * e)); self.cmd.publish(c)

    def report(self):
        if self.truth is None or self.X is None: return
        ee = math.dist(self.truth, self.X[:2]); eo = math.dist(self.truth, self.odom)
        self.e_ekf.publish(Float64(data=ee)); self.e_odom.publish(Float64(data=eo))
        ps = PoseStamped(); ps.header.frame_id = 'odom'; ps.pose.position.x, ps.pose.position.y = float(self.X[0]), float(self.X[1])
        self.path.poses.append(ps); self.path_pub.publish(self.path)
        t = self.get_clock().now().nanoseconds / 1e9 - self.t0
        if int(round(t)) % 10 == 0:
            self.get_logger().info(f't={t:5.0f}s  غلط الـ odometry {eo * 100:5.1f} سم · غلط الـ EKF {ee * 100:4.1f} سم · σ={math.sqrt(self.P[0, 0]) * 100:.1f} سم · أشعة اتستخدمت {self.g}')


rclpy.init()
rclpy.spin(EKF())
`}};_.mcl={name:"Particle filter: الروبوت تايه في المتاهة ويلاقي نفسه",world:"maze",files:{"particle_filter.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist, Point
from visualization_msgs.msg import Marker
from rclpy.qos import qos_profile_sensor_data

# خريطة المتاهة (نفس حيطان العالم): كل حيطة (x1, y1, x2, y2)
WALLS = np.array([[0, 0, 6, 0], [6, 0, 6, 6], [6, 6, 0, 6], [0, 6, 0, 0], [1.5, 0, 1.5, 4.5], [3, 1.5, 3, 6],
                  [4.5, 0, 4.5, 4.5], [1.5, 4.5, 2.4, 4.5], [3.6, 1.5, 4.5, 1.5]], float)
N = 600                                   # عدد الجزيئات (particles)
BEAMS = np.radians(np.arange(0, 360, 30)) # 12 شعاع
RMAX, SIG = 3.5, 0.35                     # الليزر لحد 3.5 م، وبنسامح في 35 سم (الخريطة مش مظبوطة 100%)
rng = np.random.default_rng(7)


def cast(px, py, pa):
    """لكل particle ولكل شعاع: أقرب حيطة (vectorized بـ numpy). px, py, pa: (N,) → (N, 12)."""
    a = pa[:, None] + BEAMS[None, :]; dx, dy = np.cos(a), np.sin(a)
    x1, y1, x2, y2 = [WALLS[:, k][None, None, :] for k in range(4)]
    ex, ey = x2 - x1, y2 - y1; ox, oy = px[:, None, None], py[:, None, None]; dx3, dy3 = dx[..., None], dy[..., None]
    den = dx3 * ey - dy3 * ex; den = np.where(np.abs(den) < 1e-9, 1e-9, den)
    t = ((x1 - ox) * ey - (y1 - oy) * ex) / den; u = ((x1 - ox) * dy3 - (y1 - oy) * dx3) / den
    t = np.where((t > 0) & (u >= 0) & (u <= 1), t, np.inf)
    return np.minimum(t.min(axis=2), RMAX)


class MCL(Node):
    """Monte Carlo Localization: 400 تخمين في كل حتة في المتاهة. كل ما الروبوت يتحرك، كل تخمين يتحرك زيه.
    وكل scan: التخمين اللي الليزر بتاعه شبه الحقيقي ياخد وزن أكبر، ونعمل resampling."""
    def __init__(self):
        super().__init__('particle_filter')
        self.p = self.random_particles(N); self.last = None; self.truth = None; self.k = 0
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', (m.pose.pose.position.x, m.pose.pose.position.y)), 10)
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10); self.mk = self.create_publisher(Marker, '/particles', 10)
        self.front = 9.0; self.right = 9.0

    def random_particles(self, n):                         # أماكن عشوائية جوه المتاهة (مش لازقة في حيطة)
        out = []
        while len(out) < n:
            x, y = rng.uniform(0.2, 5.8, 2)
            if np.min(cast(np.array([x]), np.array([y]), np.array([0.0]))) > 0.18: out.append((x, y, rng.uniform(-math.pi, math.pi)))
        return np.array(out)

    def on_odom(self, m):                                  # motion model: حرّك كل particle بنفس حركة الـ odometry + ضوضا
        p, q = m.pose.pose.position, m.pose.pose.orientation; o = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])
        if self.last is not None:
            d = o - self.last; c, s = math.cos(-self.last[2]), math.sin(-self.last[2])
            fwd, side, dth = c * d[0] - s * d[1], s * d[0] + c * d[1], (d[2] + math.pi) % (2 * math.pi) - math.pi
            if abs(fwd) + abs(dth) > 1e-4:
                n = len(self.p); th = self.p[:, 2]
                f = fwd + rng.normal(0, 0.03 * abs(fwd) + 0.002, n); r = dth + rng.normal(0, 0.05 * abs(dth) + 0.003, n)
                self.p[:, 0] += f * np.cos(th) - side * np.sin(th); self.p[:, 1] += f * np.sin(th) + side * np.cos(th); self.p[:, 2] += r
        self.last = o
        self.drive()

    def on_scan(self, m):
        n = len(m.ranges); idx = (np.round(BEAMS / m.angle_increment).astype(int)) % n
        z = np.array([m.ranges[i] for i in idx]); z = np.where(np.isfinite(z), z, RMAX)
        self.front, self.right = float(min(z[0], z[1], z[11])), float(min(z[8], z[9]))
        zhat = cast(self.p[:, 0] - 0.032 * np.cos(self.p[:, 2]), self.p[:, 1] - 0.032 * np.sin(self.p[:, 2]), self.p[:, 2])
        logw = -0.5 * np.sum(np.minimum(((zhat - z) / SIG) ** 2, 9.0), axis=1)          # الشبه بين الليزر المتوقع والحقيقي
        inside = (self.p[:, 0] > 0) & (self.p[:, 0] < 6) & (self.p[:, 1] > 0) & (self.p[:, 1] < 6)
        logw = np.where(inside, logw, -1e9); w = np.exp(logw - logw.max()); w /= w.sum()
        neff = 1.0 / np.sum(w ** 2)
        if neff < len(self.p) / 3:                                                     # low-variance resampling
            pos = (rng.random() + np.arange(len(self.p))) / len(self.p); self.p = self.p[np.searchsorted(np.cumsum(w), pos)].copy()
            self.p[:12] = self.random_particles(12)                                    # 2% عشوائي: لو كان غلطان يلحق يصلّح
            w = np.full(len(self.p), 1.0 / len(self.p))
        est = np.average(self.p[:, :2], axis=0, weights=w); spread = float(np.sqrt(np.average(np.sum((self.p[:, :2] - est) ** 2, axis=1), weights=w)))
        self.k += 1
        if self.k % 10 == 0 and self.truth:
            err = math.dist(est, self.truth)
            self.get_logger().info(f'scan {self.k:3d}: التخمين ({est[0]:.2f}, {est[1]:.2f}) · الانتشار {spread:.2f} م · البعد عن الحقيقة {err:.2f} م' + ('  ✓ لقيت نفسي' if spread < 0.3 and err < 0.3 else '') + f'  [الحقيقة ({self.truth[0]:.2f}, {self.truth[1]:.2f})]')
        mk = Marker(); mk.header.frame_id = 'world'; mk.ns = 'pf'; mk.type = Marker.POINTS; mk.scale.x = 0.08
        mk.color.r, mk.color.g, mk.color.b, mk.color.a = 1.0, 0.4, 0.1, 1.0; mk.points = [Point(x=float(a), y=float(b)) for a, b in self.p[:, :2]]
        self.mk.publish(mk)

    def drive(self):                                       # تتبّع الحيطة اللي على اليمين عشان يلف في المتاهة
        c = Twist()
        if self.front < 0.45: c.angular.z = 1.2
        else: c.linear.x = 0.18; c.angular.z = max(-0.8, min(0.8, 2.0 * (0.45 - self.right)))
        self.cmd.publish(c)


rclpy.init()
rclpy.spin(MCL())
`}};_.mapping={name:"خريطة occupancy grid من الليزر",world:"warehouse",files:{"mapper.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, OccupancyGrid, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped

RES = 0.05                                   # كل خانة 5 × 5 سم
W, H = 220, 180                              # 11 × 9 متر (المخزن 10 × 8 وحواليه هامش)
OX, OY = -0.5, -0.5                          # ركن الخريطة
L_OCC, L_FREE, L_MAX = 0.85, -0.4, 4.0       # log-odds: «اتخبط هنا» و«عدّى من هنا»


def scan_points(m, step=2):
    """الـ scan → (زوايا، مسافات) للأشعة اللي رجعت."""
    a = m.angle_min + np.arange(len(m.ranges)) * m.angle_increment
    r = np.array(m.ranges)
    ok = np.isfinite(r) & (r > m.range_min)
    return a[ok][::step], r[ok][::step]


def update_grid(L, x, y, th, ang, rng, lidar_x=-0.032):
    """occupancy grid: كل شعاع = الخانات اللي عدّى فيها فاضية، والخانة اللي خبط فيها مشغولة."""
    ox, oy = x + lidar_x * math.cos(th), y + lidar_x * math.sin(th)
    for a, r in zip(ang, rng):
        t = np.arange(0, r - RES, RES)
        fx = ((ox + t * math.cos(th + a) - OX) / RES).astype(int); fy = ((oy + t * math.sin(th + a) - OY) / RES).astype(int)
        ok = (fx >= 0) & (fx < W) & (fy >= 0) & (fy < H)
        L[fy[ok], fx[ok]] += L_FREE
        hx = int((ox + r * math.cos(th + a) - OX) / RES); hy = int((oy + r * math.sin(th + a) - OY) / RES)
        if 0 <= hx < W and 0 <= hy < H: L[hy, hx] += L_OCC
    np.clip(L, -L_MAX, L_MAX, out=L)


def grid_msg(L, seen, stamp_node):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.header.stamp = stamp_node.get_clock().now().to_msg()
    m.info.resolution = RES; m.info.width = W; m.info.height = H; m.info.origin.position.x = OX; m.info.origin.position.y = OY
    p = 1 - 1 / (1 + np.exp(L))                                  # log-odds → احتمال
    m.data = np.where(seen, (p * 100).astype(int), -1).ravel().tolist()
    return m


class Mapper(Node):
    """خريطة occupancy grid من الليزر ومكان الروبوت. المكان من /odom (فيه drift) أو من الحقيقة:
    ros2 param set /mapper use_truth true   ← وشوف الفرق في RViz (Map)"""
    def __init__(self):
        super().__init__('mapper')
        self.declare_parameter('use_truth', False)
        self.L = np.zeros((H, W)); self.seen = np.zeros((H, W), bool); self.pose = None; self.truth = None; self.n = 0
        self.create_subscription(Odometry, '/odom', lambda m: setattr(self, 'pose', m.pose.pose), 10)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', m.pose.pose), 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.pub = self.create_publisher(OccupancyGrid, '/map', 1)
        self.create_timer(2.0, lambda: self.pub.publish(grid_msg(self.L, self.seen, self)))

    def on_scan(self, m):
        P = self.truth if self.get_parameter('use_truth').value else self.pose
        if P is None: return
        th = 2 * math.atan2(P.orientation.z, P.orientation.w)
        ang, rng = scan_points(m)
        before = self.L.copy(); update_grid(self.L, P.position.x, P.position.y, th, ang, rng); self.seen |= self.L != before
        self.n += 1
        if self.n % 50 == 0:
            occ = int(np.sum(self.L > 1.0)); free = int(np.sum(self.L < -1.0))
            self.get_logger().info(f'scan {self.n}: {free} خانة فاضية و {occ} خانة حيطة (من {W * H})')


rclpy.init()
rclpy.spin(Mapper())
`,"driver.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# بيلف في ممرات المخزن بالـ odometry (زي مثال الدورية). الخريطة بيعملها البرنامج التاني
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Driver(Node):
    def __init__(self):
        super().__init__('driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i = 0

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w); gx, gy = WAYPOINTS[self.i]; d = math.hypot(gx - p.x, gy - p.y)
        cmd = Twist()
        if d < 0.1:
            self.i = (self.i + 1) % len(WAYPOINTS); self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e)); cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Driver())
`}};_.icp={name:"Scan matching (ICP): odometry من الليزر",world:"warehouse",plots:["/icp_error.data","/odom_error.data"],files:{"scan_matcher.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, OccupancyGrid, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped

from std_msgs.msg import Float64


def normals(dst):
    """اتجاه الحيطة عند كل نقطة: من النقطتين اللي جنبها في نفس الـ scan."""
    d = np.roll(dst, -1, 0) - np.roll(dst, 1, 0); L = np.hypot(d[:, 0], d[:, 1])
    n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(L, 1e-9)[:, None]
    return n, (L > 1e-6) & (L < 0.15)                    # النقطتين لازم يكونوا قريبين (نفس الحيطة)


def icp(src, dst, T0, iters=20, reject=0.25):
    """ICP نقطة لخط (point-to-line): لف src وحرّكه عشان نقطه تقع على حيطان dst. T0 = (dx, dy, dθ) تخمين أولي من العجل."""
    x, y, t = T0; nrm, good = normals(dst); ok = np.zeros(len(src), bool)
    for _ in range(iters):
        c, s = math.cos(t), math.sin(t)
        P = src @ np.array([[c, s], [-s, c]]) + [x, y]
        d2 = ((P[:, None, :] - dst[None, :, :]) ** 2).sum(2)          # المسافة من كل نقطة لكل نقطة
        j = d2.argmin(1); ok = (d2[np.arange(len(P)), j] < reject ** 2) & good[j]
        if ok.sum() < 10: break
        n, q, p = nrm[j[ok]], dst[j[ok]], P[ok]
        r = ((p - q) * n).sum(1)                                        # البعد عن خط الحيطة
        J = np.stack([n[:, 0], n[:, 1], n[:, 1] * p[:, 0] - n[:, 0] * p[:, 1]], 1)
        dx, dy, dt = np.linalg.lstsq(J, -r, rcond=None)[0]
        c2, s2 = math.cos(dt), math.sin(dt); x, y = c2 * x - s2 * y + dx, s2 * x + c2 * y + dy; t += dt
        if abs(dt) < 1e-5 and math.hypot(dx, dy) < 1e-5: break
    return np.array([x, y, t]), ok.mean()


def to_pts(m, step=4):
    a = m.angle_min + np.arange(len(m.ranges)) * m.angle_increment; r = np.array(m.ranges); ok = np.isfinite(r)
    a, r = a[ok][::step], r[ok][::step]
    return np.stack([r * np.cos(a) - 0.032, r * np.sin(a)], 1)       # في إطار الروبوت (الليدار ورا بـ 3.2 سم)


def compose(a, b):
    c, s = math.cos(a[2]), math.sin(a[2]); return np.array([a[0] + c * b[0] - s * b[1], a[1] + s * b[0] + c * b[1], a[2] + b[2]])
def between(a, b):
    c, s = math.cos(a[2]), math.sin(a[2]); d = b[:2] - a[:2]; return np.array([c * d[0] + s * d[1], -s * d[0] + c * d[1], b[2] - a[2]])


class ScanOdom(Node):
    """odometry من الليزر: كل scan بيتركّب على اللي قبله بالـ ICP، والحركة بينهم بتتجمع."""
    def __init__(self):
        super().__init__('scan_matcher')
        self.prev = None; self.pose = None; self.odom = None; self.odom_prev = None; self.truth = None; self.n = 0; self.t0 = None
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', np.array([m.pose.pose.position.x, m.pose.pose.position.y])), 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.path_pub = self.create_publisher(Path, '/icp/path', 10); self.path = Path(); self.path.header.frame_id = 'odom'
        self.e1 = self.create_publisher(Float64, '/icp_error', 10); self.e2 = self.create_publisher(Float64, '/odom_error', 10)

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.odom = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])
        if self.pose is None: self.pose = self.odom.copy()

    def on_scan(self, m):
        if self.odom is None: return
        cur = to_pts(m, 4); full = to_pts(m, 1)
        if self.prev is not None:
            guess = between(self.odom_prev, self.odom)                   # التخمين الأولي من العجل
            T, fit = icp(cur, self.prev, guess)
            self.pose = compose(self.pose, T if fit > 0.5 else guess)    # لو الـ ICP ماركبش: صدّق العجل
        self.prev, self.odom_prev = full, self.odom.copy(); self.n += 1     # المرة الجاية بنركّب على الـ scan ده كله
        if self.truth is not None and self.n % 5 == 0:
            ei, eo = np.linalg.norm(self.pose[:2] - self.truth), np.linalg.norm(self.odom[:2] - self.truth)
            self.e1.publish(Float64(data=float(ei))); self.e2.publish(Float64(data=float(eo)))
            ps = PoseStamped(); ps.header.frame_id = 'odom'; ps.pose.position.x, ps.pose.position.y = float(self.pose[0]), float(self.pose[1]); self.path.poses.append(ps); self.path_pub.publish(self.path)
            if self.n % 100 == 0:
                self.get_logger().info(f'scan {self.n}: غلط العجل {eo * 100:5.1f} سم · غلط الـ ICP {ei * 100:5.1f} سم')


rclpy.init()
rclpy.spin(ScanOdom())
`,"driver.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# بيلف في ممرات المخزن بالـ odometry (زي مثال الدورية). الخريطة بيعملها البرنامج التاني
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Driver(Node):
    def __init__(self):
        super().__init__('driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i = 0

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w); gx, gy = WAYPOINTS[self.i]; d = math.hypot(gx - p.x, gy - p.y)
        cmd = Twist()
        if d < 0.1:
            self.i = (self.i + 1) % len(WAYPOINTS); self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e)); cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Driver())
`}};_.slam={name:"SLAM صغير: خريطة ومكان مع بعض",world:"warehouse",plots:["/slam_error.data","/odom_error.data"],files:{"tiny_slam.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, OccupancyGrid, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped

RES = 0.05                                   # كل خانة 5 × 5 سم
W, H = 220, 180                              # 11 × 9 متر (المخزن 10 × 8 وحواليه هامش)
OX, OY = -0.5, -0.5                          # ركن الخريطة
L_OCC, L_FREE, L_MAX = 0.85, -0.4, 4.0       # log-odds: «اتخبط هنا» و«عدّى من هنا»


def scan_points(m, step=2):
    """الـ scan → (زوايا، مسافات) للأشعة اللي رجعت."""
    a = m.angle_min + np.arange(len(m.ranges)) * m.angle_increment
    r = np.array(m.ranges)
    ok = np.isfinite(r) & (r > m.range_min)
    return a[ok][::step], r[ok][::step]


def update_grid(L, x, y, th, ang, rng, lidar_x=-0.032):
    """occupancy grid: كل شعاع = الخانات اللي عدّى فيها فاضية، والخانة اللي خبط فيها مشغولة."""
    ox, oy = x + lidar_x * math.cos(th), y + lidar_x * math.sin(th)
    for a, r in zip(ang, rng):
        t = np.arange(0, r - RES, RES)
        fx = ((ox + t * math.cos(th + a) - OX) / RES).astype(int); fy = ((oy + t * math.sin(th + a) - OY) / RES).astype(int)
        ok = (fx >= 0) & (fx < W) & (fy >= 0) & (fy < H)
        L[fy[ok], fx[ok]] += L_FREE
        hx = int((ox + r * math.cos(th + a) - OX) / RES); hy = int((oy + r * math.sin(th + a) - OY) / RES)
        if 0 <= hx < W and 0 <= hy < H: L[hy, hx] += L_OCC
    np.clip(L, -L_MAX, L_MAX, out=L)


def grid_msg(L, seen, stamp_node):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.header.stamp = stamp_node.get_clock().now().to_msg()
    m.info.resolution = RES; m.info.width = W; m.info.height = H; m.info.origin.position.x = OX; m.info.origin.position.y = OY
    p = 1 - 1 / (1 + np.exp(L))                                  # log-odds → احتمال
    m.data = np.where(seen, (p * 100).astype(int), -1).ravel().tolist()
    return m
from std_msgs.msg import Float64


class TinySLAM(Node):
    """SLAM صغير: كل scan بيتركّب على الخريطة اللي اتعملت لحد دلوقتي (correlative scan matching)،
    وبعدين الخريطة بتتحدّث بالمكان المصحّح. الخريطة بتصلّح المكان، والمكان بيبني الخريطة."""
    def __init__(self):
        super().__init__('tiny_slam')
        self.L = np.zeros((H, W)); self.seen = np.zeros((H, W), bool); self.pose = None; self.odom = None; self.odom_prev = None; self.truth = None; self.n = 0
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', np.array([m.pose.pose.position.x, m.pose.pose.position.y])), 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.pub = self.create_publisher(OccupancyGrid, '/map', 1); self.path_pub = self.create_publisher(Path, '/slam/path', 10)
        self.path = Path(); self.path.header.frame_id = 'odom'
        self.e1 = self.create_publisher(Float64, '/slam_error', 10); self.e2 = self.create_publisher(Float64, '/odom_error', 10)
        self.create_timer(2.0, lambda: self.pub.publish(grid_msg(self.L, self.seen, self)))
        # كل التوليفات اللي هنجربها حوالين التخمين: ±10 سم و ±3°
        dx = np.arange(-0.1, 0.101, 0.025); dth = np.radians(np.arange(-3, 3.1, 1.0))
        self.cand = np.array([(a, b, c) for a in dx for b in dx for c in dth])

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.odom = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])
        if self.pose is None: self.pose = self.odom.copy(); self.odom_prev = self.odom.copy()

    def match(self, guess, ang, rng):
        """جرّب كل التوليفات، واختار اللي نقط الليزر بتاعتها بتقع على حيطان أكتر في الخريطة."""
        C = guess + self.cand
        ox = C[:, 0:1] - 0.032 * np.cos(C[:, 2:3]); oy = C[:, 1:2] - 0.032 * np.sin(C[:, 2:3])
        ex = ((ox + rng * np.cos(C[:, 2:3] + ang) - OX) / RES).astype(int).clip(0, W - 1)
        ey = ((oy + rng * np.sin(C[:, 2:3] + ang) - OY) / RES).astype(int).clip(0, H - 1)
        score = self.L[ey, ex].sum(1)
        return C[score.argmax()]

    def on_scan(self, m):
        if self.odom is None: return
        c, s = math.cos(self.odom_prev[2]), math.sin(self.odom_prev[2]); d = self.odom - self.odom_prev
        step = np.array([c * d[0] + s * d[1], -s * d[0] + c * d[1], d[2]])                   # الحركة من العجل
        c, s = math.cos(self.pose[2]), math.sin(self.pose[2])
        guess = self.pose + [c * step[0] - s * step[1], s * step[0] + c * step[1], step[2]]
        self.odom_prev = self.odom.copy()
        ang, rng = scan_points(m)
        self.pose = self.match(guess, ang, rng) if self.n > 10 else guess                  # أول ثانيتين: لسه مفيش خريطة
        before = self.L.copy(); update_grid(self.L, *self.pose, ang, rng); self.seen |= self.L != before
        self.n += 1
        if self.truth is not None and self.n % 5 == 0:
            es, eo = np.linalg.norm(self.pose[:2] - self.truth), np.linalg.norm(self.odom[:2] - self.truth)
            self.e1.publish(Float64(data=float(es))); self.e2.publish(Float64(data=float(eo)))
            ps = PoseStamped(); ps.header.frame_id = 'odom'; ps.pose.position.x, ps.pose.position.y = float(self.pose[0]), float(self.pose[1]); self.path.poses.append(ps); self.path_pub.publish(self.path)
            if self.n % 100 == 0:
                self.get_logger().info(f'scan {self.n}: غلط الـ odometry {eo * 100:5.1f} سم · غلط الـ SLAM {es * 100:5.1f} سم')


rclpy.init()
rclpy.spin(TinySLAM())
`,"driver.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# بيلف في ممرات المخزن بالـ odometry (زي مثال الدورية). الخريطة بيعملها البرنامج التاني
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Driver(Node):
    def __init__(self):
        super().__init__('driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i = 0

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w); gx, gy = WAYPOINTS[self.i]; d = math.hypot(gx - p.x, gy - p.y)
        cmd = Twist()
        if d < 0.1:
            self.i = (self.i + 1) % len(WAYPOINTS); self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e)); cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Driver())
`}};_.astar={name:"A* و pure pursuit في المخزن",world:"warehouse",files:{"astar_planner.py":`import math
import heapq
import time
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry, Path, OccupancyGrid
from geometry_msgs.msg import Twist, PoseStamped

RES = 0.1                                    # كل خانة 10 سم
W, H = 100, 80                               # المخزن 10 × 8 متر
SHELVES = [[1.5, 1.5, 2.5, 0.6], [1.5, 3.7, 2.5, 0.6], [1.5, 5.9, 2.5, 0.6], [5.5, 1.5, 3, 0.6], [5.5, 3.7, 3, 0.6], [5.5, 5.9, 3, 0.6]]
ROBOT_R = 0.12                               # نص قطر الروبوت
LETHAL = 254


def static_map(barrels=True):
    """الخريطة: الحيطان والأرفف (والبراميل لو barrels=True). 1 = مشغول."""
    occ = np.zeros((H, W), bool); occ[0, :] = occ[-1, :] = occ[:, 0] = occ[:, -1] = True
    for x, y, w, h in SHELVES: occ[int(y / RES):int(np.ceil((y + h) / RES)), int(x / RES):int(np.ceil((x + w) / RES))] = True
    if barrels:
        yy, xx = np.mgrid[0:H, 0:W] * RES + RES / 2
        for cx, cy, r in [[4.8, 4.0, 0.15], [9.0, 0.8, 0.2], [0.6, 7.2, 0.2]]: occ |= (xx - cx) ** 2 + (yy - cy) ** 2 < r * r
    return occ


def inflate(occ):
    """costmap: المشغول 254، واللي أقرب من نص قطر الروبوت 253، وبعدين التكلفة بتقل مع البعد (زي Nav2)."""
    d = np.where(occ, 0.0, 99.0); step = np.array([[1, 1.414, 1], [1.414, 0, 1.414], [1, 1.414, 1]]) * RES
    for _ in range(8):                                         # مسافة لأقرب حاجة لحد 80 سم (تقريب)
        p = np.pad(d, 1, constant_values=99.0)
        d = np.minimum.reduce([p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] + step[dy + 1, dx + 1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
    cost = np.where(d <= ROBOT_R, 253, (252 * np.exp(-6.0 * (d - ROBOT_R))).astype(int))
    cost[occ] = LETHAL
    return cost


def astar(cost, start, goal, use_h=True):
    """A* على الخانات (8 اتجاهات). use_h=False = Dijkstra. بيرجّع (المسار بالمتر، عدد الخانات اللي فتحها)."""
    sx, sy = int(start[0] / RES), int(start[1] / RES); gx, gy = int(goal[0] / RES), int(goal[1] / RES)
    if cost[gy, gx] >= 253: return None, 0
    g = {(sx, sy): 0.0}; came = {}; openq = [(0.0, sx, sy)]; done = set()
    while openq:
        _, x, y = heapq.heappop(openq)
        if (x, y) in done: continue
        done.add((x, y))
        if (x, y) == (gx, gy): break
        for dx, dy, step in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
            nx, ny = x + dx, y + dy
            if not (0 <= nx < W and 0 <= ny < H) or cost[ny, nx] >= 253: continue
            ng = g[(x, y)] + step * (1 + cost[ny, nx] / 50.0)          # الخانات القريبة من الحاجات أغلى
            if ng < g.get((nx, ny), 1e18):
                g[(nx, ny)] = ng; came[(nx, ny)] = (x, y)
                h = math.hypot(gx - nx, gy - ny) if use_h else 0.0
                heapq.heappush(openq, (ng + h, nx, ny))
    if (gx, gy) not in came and (gx, gy) != (sx, sy): return None, len(done)
    path, c = [], (gx, gy)
    while c != (sx, sy): path.append(c); c = came[c]
    path.append((sx, sy)); path.reverse()
    return [((x + 0.5) * RES, (y + 0.5) * RES) for x, y in path], len(done)


def pure_pursuit(pose, path, look=0.35, vmax=0.2):
    """Pure pursuit: دوّر على نقطة على المسار على بعد look، ولف ناحيتها بقوس."""
    x, y, th = pose
    i = min(range(len(path)), key=lambda k: math.hypot(path[k][0] - x, path[k][1] - y))
    tgt = next((p for p in path[i:] if math.hypot(p[0] - x, p[1] - y) >= look), path[-1])
    dx, dy = tgt[0] - x, tgt[1] - y; lx = math.cos(th) * dx + math.sin(th) * dy; ly = -math.sin(th) * dx + math.cos(th) * dy
    if lx < 0.05 and abs(math.atan2(ly, lx)) > 0.8: return 0.0, 1.2 if ly > 0 else -1.2, i     # النقطة ورايا: لف الأول
    k = 2 * ly / max(lx * lx + ly * ly, 1e-6)                    # الانحناء
    v = vmax / (1 + 1.5 * abs(k)); return v, max(-1.5, min(1.5, v * k)), i


def path_msg(pts, frame='odom'):
    m = Path(); m.header.frame_id = frame
    for x, y in pts:
        ps = PoseStamped(); ps.header.frame_id = frame; ps.pose.position.x, ps.pose.position.y = float(x), float(y); m.poses.append(ps)
    return m


def grid_msg(cost):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.info.resolution = RES; m.info.width = W; m.info.height = H
    m.data = np.where(cost >= 253, 100, (cost / 253 * 60).astype(int)).ravel().tolist(); return m


GOALS = [(9.3, 7.2), (4.75, 2.9), (0.6, 0.6)]


class Planner(Node):
    """A* على خريطة المخزن، وبعدين pure pursuit يمشي على المسار. لكل هدف بيقارن A* بـ Dijkstra."""
    def __init__(self):
        super().__init__('astar_planner')
        self.cost = inflate(static_map()); self.pose = None; self.path = None; self.i = 0
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10); self.plan_pub = self.create_publisher(Path, '/plan', 10)
        self.map_pub = self.create_publisher(OccupancyGrid, '/costmap', 1)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_timer(0.1, self.control); self.create_timer(3.0, lambda: self.map_pub.publish(grid_msg(self.cost)))

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def plan(self):
        goal = GOALS[self.i]
        self.path, n_a = astar(self.cost, self.pose, goal)
        _, n_d = astar(self.cost, self.pose, goal, use_h=False)
        L = sum(math.dist(a, b) for a, b in zip(self.path, self.path[1:]))
        self.get_logger().info(f'هدف {self.i + 1} {goal}: مسار {L:.1f} م · A* فتح {n_a} خانة · Dijkstra فتح {n_d}')
        self.plan_pub.publish(path_msg(self.path))

    def control(self):
        if self.pose is None or self.i >= len(GOALS): return
        if self.path is None: self.plan()
        if math.dist(self.pose[:2], GOALS[self.i]) < 0.15:
            self.cmd.publish(Twist()); self.get_logger().info(f'وصلت للهدف {self.i + 1} ✓'); self.i += 1; self.path = None; return
        v, w, _ = pure_pursuit(self.pose, self.path)
        c = Twist(); c.linear.x, c.angular.z = v, w; self.cmd.publish(c)


rclpy.init()
rclpy.spin(Planner())
`}};_.nav2={name:"Nav2 صغير: costmap وإعادة تخطيط",world:"warehouse",files:{"mini_nav2.py":`import math
import heapq
import time
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry, Path, OccupancyGrid
from geometry_msgs.msg import Twist, PoseStamped

from rclpy.action import ActionServer, CancelResponse
from rclpy.qos import qos_profile_sensor_data
from nav2_msgs.action import NavigateToPose
from sensor_msgs.msg import LaserScan
RES = 0.1                                    # كل خانة 10 سم
W, H = 100, 80                               # المخزن 10 × 8 متر
SHELVES = [[1.5, 1.5, 2.5, 0.6], [1.5, 3.7, 2.5, 0.6], [1.5, 5.9, 2.5, 0.6], [5.5, 1.5, 3, 0.6], [5.5, 3.7, 3, 0.6], [5.5, 5.9, 3, 0.6]]
ROBOT_R = 0.12                               # نص قطر الروبوت
LETHAL = 254


def static_map(barrels=True):
    """الخريطة: الحيطان والأرفف (والبراميل لو barrels=True). 1 = مشغول."""
    occ = np.zeros((H, W), bool); occ[0, :] = occ[-1, :] = occ[:, 0] = occ[:, -1] = True
    for x, y, w, h in SHELVES: occ[int(y / RES):int(np.ceil((y + h) / RES)), int(x / RES):int(np.ceil((x + w) / RES))] = True
    if barrels:
        yy, xx = np.mgrid[0:H, 0:W] * RES + RES / 2
        for cx, cy, r in [[4.8, 4.0, 0.15], [9.0, 0.8, 0.2], [0.6, 7.2, 0.2]]: occ |= (xx - cx) ** 2 + (yy - cy) ** 2 < r * r
    return occ


def inflate(occ):
    """costmap: المشغول 254، واللي أقرب من نص قطر الروبوت 253، وبعدين التكلفة بتقل مع البعد (زي Nav2)."""
    d = np.where(occ, 0.0, 99.0); step = np.array([[1, 1.414, 1], [1.414, 0, 1.414], [1, 1.414, 1]]) * RES
    for _ in range(8):                                         # مسافة لأقرب حاجة لحد 80 سم (تقريب)
        p = np.pad(d, 1, constant_values=99.0)
        d = np.minimum.reduce([p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] + step[dy + 1, dx + 1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
    cost = np.where(d <= ROBOT_R, 253, (252 * np.exp(-6.0 * (d - ROBOT_R))).astype(int))
    cost[occ] = LETHAL
    return cost


def astar(cost, start, goal, use_h=True):
    """A* على الخانات (8 اتجاهات). use_h=False = Dijkstra. بيرجّع (المسار بالمتر، عدد الخانات اللي فتحها)."""
    sx, sy = int(start[0] / RES), int(start[1] / RES); gx, gy = int(goal[0] / RES), int(goal[1] / RES)
    if cost[gy, gx] >= 253: return None, 0
    g = {(sx, sy): 0.0}; came = {}; openq = [(0.0, sx, sy)]; done = set()
    while openq:
        _, x, y = heapq.heappop(openq)
        if (x, y) in done: continue
        done.add((x, y))
        if (x, y) == (gx, gy): break
        for dx, dy, step in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
            nx, ny = x + dx, y + dy
            if not (0 <= nx < W and 0 <= ny < H) or cost[ny, nx] >= 253: continue
            ng = g[(x, y)] + step * (1 + cost[ny, nx] / 50.0)          # الخانات القريبة من الحاجات أغلى
            if ng < g.get((nx, ny), 1e18):
                g[(nx, ny)] = ng; came[(nx, ny)] = (x, y)
                h = math.hypot(gx - nx, gy - ny) if use_h else 0.0
                heapq.heappush(openq, (ng + h, nx, ny))
    if (gx, gy) not in came and (gx, gy) != (sx, sy): return None, len(done)
    path, c = [], (gx, gy)
    while c != (sx, sy): path.append(c); c = came[c]
    path.append((sx, sy)); path.reverse()
    return [((x + 0.5) * RES, (y + 0.5) * RES) for x, y in path], len(done)


def pure_pursuit(pose, path, look=0.35, vmax=0.2):
    """Pure pursuit: دوّر على نقطة على المسار على بعد look، ولف ناحيتها بقوس."""
    x, y, th = pose
    i = min(range(len(path)), key=lambda k: math.hypot(path[k][0] - x, path[k][1] - y))
    tgt = next((p for p in path[i:] if math.hypot(p[0] - x, p[1] - y) >= look), path[-1])
    dx, dy = tgt[0] - x, tgt[1] - y; lx = math.cos(th) * dx + math.sin(th) * dy; ly = -math.sin(th) * dx + math.cos(th) * dy
    if lx < 0.05 and abs(math.atan2(ly, lx)) > 0.8: return 0.0, 1.2 if ly > 0 else -1.2, i     # النقطة ورايا: لف الأول
    k = 2 * ly / max(lx * lx + ly * ly, 1e-6)                    # الانحناء
    v = vmax / (1 + 1.5 * abs(k)); return v, max(-1.5, min(1.5, v * k)), i


def path_msg(pts, frame='odom'):
    m = Path(); m.header.frame_id = frame
    for x, y in pts:
        ps = PoseStamped(); ps.header.frame_id = frame; ps.pose.position.x, ps.pose.position.y = float(x), float(y); m.poses.append(ps)
    return m


def grid_msg(cost):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.info.resolution = RES; m.info.width = W; m.info.height = H
    m.data = np.where(cost >= 253, 100, (cost / 253 * 60).astype(int)).ravel().tolist(); return m


class MiniNav2(Node):
    """نسخة صغيرة من Nav2: action «navigate_to_pose»، و costmap فيها طبقتين (الخريطة + اللي الليزر شايفه)،
    و A* (global planner)، و pure pursuit (controller)، وإعادة تخطيط لو ظهرت حاجة على المسار.
    الخريطة القديمة مافيهاش البراميل: الروبوت هيكتشفها بالليزر."""
    def __init__(self):
        super().__init__('mini_nav2')
        self.static = static_map(barrels=False); self.seen = np.zeros((H, W), bool); self.cost = inflate(self.static)
        self.ob = np.zeros((H, W))                         # obstacle layer (log-odds): بيتعلّم ويتمسح
        near = self.static.copy()
        for _ in range(3): near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
        self.near_static = near                            # 30 سم حوالين الخريطة: الليزر هنا = نفس الحيطة (الـ odometry مش مظبوطة)
        self.pose = None; self.dirty = False
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10); self.plan_pub = self.create_publisher(Path, '/plan', 10)
        self.map_pub = self.create_publisher(OccupancyGrid, '/global_costmap/costmap', 1)
        # مكان الروبوت على الخريطة: في Nav2 الحقيقي ده من AMCL (الجزء 13). هنا بناخده من الحقيقة عشان نركّز على التخطيط،
        # وجرّب تغيّره لـ '/odom': الـ drift هيخلّي الليزر يشوف الحيطان في أماكن غلط، والروبوت يتلخبط
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_odom, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_timer(2.0, lambda: self.map_pub.publish(grid_msg(self.cost)))
        ActionServer(self, NavigateToPose, 'navigate_to_pose', self.execute, cancel_callback=lambda g: CancelResponse.ACCEPT)

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def on_scan(self, m):                                # obstacle layer: الليزر بيعلّم الحاجات، وبيمسح اللي اتشالت
        if self.pose is None: return
        x, y, th = self.pose; r = np.array(m.ranges); a = m.angle_min + np.arange(len(r)) * m.angle_increment
        ok = np.isfinite(r) & (r < 2.5); r, a = r[ok][::3], a[ok][::3]
        for t in np.arange(0.15, 2.4, RES):                  # الخانات اللي الشعاع عدّى عليها: فاضية
            on = t < r - RES; fx = ((x + t * np.cos(th + a[on])) / RES).astype(int); fy = ((y + t * np.sin(th + a[on])) / RES).astype(int)
            inb = (fx >= 0) & (fx < W) & (fy >= 0) & (fy < H); self.ob[fy[inb], fx[inb]] -= 0.4
        hx = ((x + r * np.cos(th + a)) / RES).astype(int); hy = ((y + r * np.sin(th + a)) / RES).astype(int)
        inb = (hx >= 0) & (hx < W) & (hy >= 0) & (hy < H); self.ob[hy[inb], hx[inb]] += 1.2
        np.clip(self.ob, -2, 4, out=self.ob)
        new = (self.ob > 1.5) & ~self.near_static
        if (new != self.seen).sum() >= 2: self.seen = new; self.dirty = True

    def execute(self, gh):
        goal = (gh.request.pose.pose.position.x, gh.request.pose.pose.position.y); t0 = time.time()
        self.get_logger().info(f'هدف: {goal}')
        path, n = astar(self.cost, self.pose, goal)
        if path is None:
            self.get_logger().error('مفيش طريق!'); gh.abort(); return NavigateToPose.Result()
        self.plan_pub.publish(path_msg(path)); replans = 0
        while math.dist(self.pose[:2], goal) > 0.15:
            if gh.is_cancel_requested:
                self.cmd.publish(Twist()); gh.canceled(); return NavigateToPose.Result()
            if self.dirty:                                     # الليزر شاف حاجة جديدة: حدّث الـ costmap
                self.dirty = False; self.cost = inflate(self.static | self.seen)
                _, _, i = pure_pursuit(self.pose, path)
                if max(self.cost[int(py / RES), int(px / RES)] for px, py in path[i:]) >= 253:
                    self.cmd.publish(Twist()); path, n = astar(self.cost, self.pose, goal); replans += 1
                    if path is None: self.get_logger().error('اتقفل الطريق'); gh.abort(); return NavigateToPose.Result()
                    self.get_logger().warn(f'حاجة جديدة على المسار: خطة جديدة ({len(path) * RES:.1f} م)'); self.plan_pub.publish(path_msg(path))
            v, w, _ = pure_pursuit(self.pose, path)
            c = Twist(); c.linear.x, c.angular.z = v, w; self.cmd.publish(c)
            fb = NavigateToPose.Feedback(); fb.distance_remaining = math.dist(self.pose[:2], goal); fb.navigation_time = time.time() - t0; fb.number_of_recoveries = replans
            gh.publish_feedback(fb); time.sleep(0.1)
        self.cmd.publish(Twist()); gh.succeed(); return NavigateToPose.Result()


rclpy.init()
rclpy.spin(MiniNav2())
`,"mission.py":`import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from nav2_msgs.action import NavigateToPose

# نفس الكود بالظبط هيشتغل مع Nav2 الحقيقي: الـ action اسمه navigate_to_pose
GOALS = [(4.75, 6.9), (9.3, 2.9), (0.6, 0.6)]


class Mission(Node):
    def __init__(self):
        super().__init__('mission')
        self.client = ActionClient(self, NavigateToPose, 'navigate_to_pose'); self.i = 0; self.last = -1.0
        self.create_timer(1.0, self.start)

    def start(self):
        if not hasattr(self, 'go') and self.client.server_is_ready(): self.go = True; self.send()

    def send(self):
        if self.i >= len(GOALS): self.get_logger().info('المهمة خلصت ✓'); return
        g = NavigateToPose.Goal(); g.pose.header.frame_id = 'map'; g.pose.pose.position.x, g.pose.pose.position.y = GOALS[self.i]
        self.client.send_goal_async(g, feedback_callback=self.on_fb).add_done_callback(
            lambda f: f.result().get_result_async().add_done_callback(self.on_result))

    def on_fb(self, msg):
        f = msg.feedback
        if f.navigation_time - self.last >= 3:
            self.last = f.navigation_time; self.get_logger().info(f'هدف {self.i + 1}: باقي {f.distance_remaining:.1f} م · خطط تاني {f.number_of_recoveries} مرة')

    def on_result(self, f):
        self.get_logger().info(f'هدف {self.i + 1}: ' + {4: 'وصل ✓', 5: 'اتلغى', 6: 'فشل ✗'}.get(f.result().status, '?'))
        self.i += 1; self.last = -1.0; self.send()


rclpy.init()
rclpy.spin(Mission())
`}};_.bc={name:"Behavior cloning: شبكة بتتعلم تسوق من مدرّس",world:"corridor",files:{"behavior_cloning.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist
from std_msgs.msg import Bool

ANGLES = [-120, -90, -75, -60, -45, -30, -15, 0, 15, 30, 60, 90]     # الأشعة اللي الشبكة بتشوفها (درجات)
DEMO_SECONDS = 90                                                  # المدرّس بيسوق دقيقة ونص


def beam(scan, deg):
    i = int(round(math.radians(deg % 360) / scan.angle_increment)) % len(scan.ranges); r = scan.ranges[i]
    return r if scan.range_min < r < scan.range_max else scan.range_max


def expert(scan):
    """المدرّس: نفس الـ wall follower (الحيطة على اليمين على بعد 40 سم)."""
    a, b = beam(scan, -90), beam(scan, -60); front = min(beam(scan, d) for d in (-20, -10, 0, 10, 20))
    alpha = math.atan2(a - b * math.cos(math.radians(30)), b * math.sin(math.radians(30))); dist = a * math.cos(alpha)
    if front < 0.45: return 0.0, 1.2
    if a > 1.2 and b > 1.4: return 0.12, -0.6
    return 0.18, max(-1.5, min(1.5, 2.0 * (0.4 - dist) + 1.5 * alpha))


def features(scan): return np.array([min(beam(scan, d), 2.0) for d in ANGLES])


class MLP:
    """شبكة صغيرة: 12 مدخل → 32 → 32 → 2 مخرج (v و ω)، بـ numpy بس."""
    def __init__(self, n_in=12, h=32, seed=0):
        r = np.random.default_rng(seed); self.W = [r.normal(0, 1 / math.sqrt(a), (a, b)) for a, b in ((n_in, h), (h, h), (h, 2))]; self.b = [np.zeros(h), np.zeros(h), np.zeros(2)]
    def forward(self, X):
        self.a = [X]
        for k in range(3):
            z = self.a[-1] @ self.W[k] + self.b[k]; self.a.append(np.tanh(z) if k < 2 else z)
        return self.a[-1]
    def train(self, X, Y, epochs=1500, lr=0.03):
        for ep in range(epochs):
            err = self.forward(X) - Y; g = 2 * err / len(X)
            for k in (2, 1, 0):                                  # backpropagation
                gW, gb = self.a[k].T @ g, g.sum(0)
                if k: g = (g @ self.W[k].T) * (1 - self.a[k] ** 2)
                self.W[k] -= lr * gW; self.b[k] -= lr * gb
        return float((err ** 2).mean())


class BehaviorCloning(Node):
    def __init__(self):
        super().__init__('behavior_cloning')
        self.declare_parameter('dagger', False)                 # ros2 param set /behavior_cloning dagger true
        self.X, self.Y = [], []; self.net = MLP(); self.mu = None; self.phase = 'demo'; self.t0 = None
        self.bumps = 0; self.diff = []; self.last_train = 0.0
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_subscription(Bool, '/bumper', lambda m: setattr(self, 'bumps', self.bumps + 1) if m.data else None, 10)

    def fit(self):
        X, Y = np.array(self.X), np.array(self.Y); self.mu, self.sd = X.mean(0), X.std(0) + 1e-6
        loss = self.net.train((X - self.mu) / self.sd, Y); return loss, len(X)

    def on_scan(self, scan):
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now; self.get_logger().info('المدرّس بيسوق ويسجّل…')
        f, (ve, we) = features(scan), expert(scan)
        if self.phase == 'demo':
            self.X.append(f); self.Y.append((ve, we)); v, w = ve, we
            if now - self.t0 > DEMO_SECONDS:
                loss, n = self.fit(); self.phase = 'student'; self.t1 = now; self.bumps = 0; self.last_train = now
                self.get_logger().info(f'اتعلمت من {n} مثال (الغلط {loss:.4f}). دلوقتي الشبكة هي اللي بتسوق')
        else:
            v, w = self.net.forward(((f - self.mu) / self.sd)[None])[0]; self.diff.append(abs(w - we))
            if self.get_parameter('dagger').value:                   # DAgger: المدرّس بيصحّح الأماكن اللي الطالب وصلها
                self.X.append(f); self.Y.append((ve, we))
                if now - self.last_train > 30: loss, n = self.fit(); self.last_train = now; self.get_logger().info(f'DAgger: اتدربت تاني على {n} مثال')
            if len(self.diff) % 100 == 0:
                self.get_logger().info(f'الطالب سايق {now - self.t1:5.0f} ث · الفرق عن المدرّس في ω {np.mean(self.diff[-100:]):.2f} · خبطات {self.bumps}')
        c = Twist(); c.linear.x, c.angular.z = float(np.clip(v, 0, 0.22)), float(np.clip(w, -1.5, 1.5)); self.pub.publish(c)


rclpy.init()
rclpy.spin(BehaviorCloning())
`}};_.qlearn={name:"Q-learning: الروبوت بيتعلم يتجنب لوحده",world:"empty",files:{"q_learner.py":`import math
import random
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist, PoseStamped

ACTIONS = [(0.2, 0.0), (0.0, 1.2), (0.0, -1.2)]           # لقدام، لف شمال، لف يمين
NAMES = ['لقدام', 'شمال', 'يمين']
STARTS = [(1, 1), (3, 3), (5, 1), (1, 5), (5, 5), (3, 1.5), (2, 4)]   # أماكن فاضية في الأوضة (6 × 6)


def sector(scan, a0, a1):
    n = len(scan.ranges); r = [scan.ranges[int(round(math.radians(d % 360) / scan.angle_increment)) % n] for d in range(a0, a1 + 1, 5)]
    return min(x if math.isfinite(x) else 3.5 for x in r)


def level(d): return 0 if d < 0.35 else (1 if d < 0.8 else 2)    # قريب، متوسط، بعيد


class QLearner(Node):
    """Q-learning: الروبوت بيتعلم يتجنب الحاجات لوحده. الحالة = (شمال، قدام، يمين) كل واحد قريب/متوسط/بعيد = 27 حالة.
    المكافأة: +1 لو مشي لقدام في أمان، −0.1 لو لف، −20 لو خبط (وبعدين نرجّعه لمكان عشوائي)."""
    def __init__(self):
        super().__init__('q_learner')
        self.Q = np.zeros((27, 3)); self.eps = 1.0; self.prev = None; self.steps = 0; self.ep_steps = 0; self.episodes = []; self.k = 0
        self.alpha, self.gamma = 0.2, 0.9
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10); self.tp = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)

    def teleport(self):
        x, y = random.choice(STARTS); m = PoseStamped(); m.pose.position.x, m.pose.position.y = x, y
        th = random.uniform(-math.pi, math.pi); m.pose.orientation.z, m.pose.orientation.w = math.sin(th / 2), math.cos(th / 2); self.tp.publish(m)

    def on_scan(self, scan):
        L, F, R = sector(scan, 30, 90), sector(scan, -25, 25), sector(scan, -90, -30)
        s = level(L) * 9 + level(F) * 3 + level(R); crash = min(L, F, R) < 0.17
        if self.prev is not None:                               # تحديث Q للخطوة اللي فاتت
            ps, pa = self.prev
            r = -20.0 if crash else (1.0 if pa == 0 else -0.1)
            target = r if crash else r + self.gamma * self.Q[s].max()
            self.Q[ps, pa] += self.alpha * (target - self.Q[ps, pa])
        self.steps += 1; self.ep_steps += 1
        if crash:                                               # الحلقة (episode) خلصت
            self.episodes.append(self.ep_steps); self.ep_steps = 0; self.prev = None
            self.pub.publish(Twist()); self.teleport(); self.eps = max(0.05, self.eps * 0.85)   # كل ما يخبط، يجرّب عشوائي أقل
            if len(self.episodes) % 10 == 0:
                self.k += 1; self.get_logger().info(f'{len(self.episodes):3d} خبطة · متوسط آخر 10: {np.mean(self.episodes[-10:]):5.0f} خطوة قبل الخبطة · ε = {self.eps:.2f}')
            return
        a = random.randrange(3) if random.random() < self.eps else int(self.Q[s].argmax())   # ε-greedy
        self.prev = (s, a); v, w = ACTIONS[a]; c = Twist(); c.linear.x, c.angular.z = v, w; self.pub.publish(c)
        if self.steps % 1500 == 0:
            seen = [k for k in range(27) if self.Q[k].any()]
            near = [k for k in seen if k // 3 % 3 == 0]; far = [k for k in seen if k // 3 % 3 == 2]
            pct = lambda ks: 100 * np.mean([self.Q[k].argmax() == 0 for k in ks]) if ks else 0
            self.get_logger().info(f'اتعلمت ({len(seen)} حالة شافها): لما قدامي فاضي بيمشي لقدام في {pct(far):.0f}% منهم · لما قدامي حيطة قريبة بيمشي لقدام في {pct(near):.0f}% بس')


rclpy.init()
rclpy.spin(QLearner())
`}};_.lang={name:"أوامر بالكلام: من جملة لخطة مهارات",world:"empty",files:{"say_to_robot.py":`import math
import re
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist
from std_msgs.msg import String

# المهارات اللي الروبوت يعرفها (زي الـ tools اللي بنديها لموديل لغوي). كل مهارة ليها كلمات بتدل عليها
SKILLS = {
    'forward': ['امشي', 'قدام', 'لقدام', 'اتقدم', 'روح', 'ناحيته', 'forward', 'go', 'ahead'],
    'back':    ['ورا', 'لورا', 'ارجع', 'back', 'backward'],
    'left':    ['شمال', 'الشمال', 'left'],
    'right':   ['يمين', 'اليمين', 'right'],
    'explore': ['فاضي', 'فاضية', 'مفتوح', 'free', 'open', 'explore'],
    'home':    ['البيت', 'البداية', 'مكانك', 'home', 'start'],
    'stop':    ['اقف', 'استنى', 'stop', 'wait'],
}
DEMO = ['امشي مترين لقدام', 'امشي 5 متر كمان', 'لف شمال 90 وبعدين امشي متر', 'دوّر على مكان فاضي وروح ناحيته', 'ارجع البيت']
AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')


def understand(clause):
    """جملة صغيرة → (مهارة، رقم). بيدّي كل مهارة «درجة» = كام كلمة من كلماتها موجودة (زي SayCan بس من غير موديل)."""
    words = re.findall(r'[\\w.]+', clause.translate(AR).lower())
    score = {k: sum(w in v for w in words) for k, v in SKILLS.items()}
    if score['home']: score['back'] = score['forward'] = 0           # «ارجع البيت» / «روح البيت» = البيت
    best = max(score, key=score.get)
    nums = [float(w) for w in words if re.fullmatch(r'\\d+(\\.\\d+)?', w)]
    if not nums: nums = [0.5] if 'نص' in words else [2.0] if 'مترين' in words else [1.0] if 'متر' in words else []
    return (best if score[best] else None), (nums[0] if nums else None), score


class SayToRobot(Node):
    """اكتب للروبوت جملة على /cmd_text، وهو يقسمها لمهارات وينفّذهم واحدة ورا التانية.
    وقبل أي مهارة بيسأل الليزر: «أقدر؟» (affordance). لو مش هيقدر، بيقول ويعمل أحسن حاجة ممكنة."""
    def __init__(self):
        super().__init__('say_to_robot')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(String, '/cmd_text', self.on_text, 10)
        self.scan = None; self.pose = None; self.home = None; self.plan = []; self.job = None; self.demo = list(DEMO)
        self.create_timer(0.05, self.tick)

    def on_scan(self, m): self.scan = m
    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))
        if self.home is None: self.home = self.pose

    def ray(self, deg):                                       # أقرب حاجة في اتجاه (±6°)
        s = self.scan; n = len(s.ranges); best = 3.5
        for d in range(deg - 6, deg + 7, 2):
            r = s.ranges[int(round(math.radians(d % 360) / s.angle_increment)) % n]
            if math.isfinite(r) and s.range_min < r < best: best = r
        return best

    def on_text(self, m): self.say(m.data)

    def say(self, text):
        clauses = [c for c in re.split(r'\\s+وبعدين\\s+|\\s+و(?=\\S)|\\s+then\\s+|\\s+and\\s+|[,،]', text) if c.strip()]
        plan = []
        for c in clauses:
            skill, num, score = understand(c)
            if skill is None:
                self.get_logger().info(f'🤔 مش فاهم «{c.strip()}»: أعرف {", ".join(SKILLS)}'); continue
            plan.append((skill, num))
        self.get_logger().info(f'🗣 «{text}» → الخطة: ' + ' ← '.join(f'{k}({v:g})' if v is not None else f'{k}()' for k, v in plan))
        self.plan += plan

    def start(self, skill, num):
        x, y, th = self.pose
        if skill == 'forward':
            want = num if num is not None else 0.5; room = self.ray(0) - 0.3          # affordance: فيه مكان قدامي؟
            if want > room:
                why = f'الحيطة على بعد {room + 0.3:.2f} م' if room + 0.3 < 3.4 else 'الليزر مش شايف أبعد من 3.5 م'
                self.get_logger().info(f'⚠️ قلتلي {want:g} م، بس {why}: همشي {max(0, room):.2f} م بس')
                want = max(0.0, room)
            self.job = ('move', x, y, want, 1)
        elif skill == 'back':
            want = num if num is not None else 0.3; room = self.ray(180) - 0.3
            self.job = ('move', x, y, min(want, max(0.0, room)), -1)
        elif skill in ('left', 'right'):
            deg = num if num is not None else 90
            self.job = ('turn', th + math.radians(deg) * (1 if skill == 'left' else -1))
        elif skill == 'explore':
            best = max(range(0, 360, 15), key=self.ray)                               # الاتجاه اللي فيه أبعد مسافة
            self.get_logger().info(f'🔍 أفضى اتجاه: {best if best <= 180 else best - 360}° (فاضي {self.ray(best):.1f} م)')
            self.job = ('turn', th + math.radians(best))
        elif skill == 'home':
            hx, hy, _ = self.home; self.job = ('goto', hx, hy)
        elif skill == 'stop':
            self.job = ('wait', 20)

    def tick(self):
        if self.scan is None or self.pose is None: return
        if self.job is None:
            if not self.plan and self.demo: self.say(self.demo.pop(0)); return
            if not self.plan: self.pub.publish(Twist()); return
            self.start(*self.plan.pop(0)); return
        x, y, th = self.pose; c = Twist(); j = self.job; done = False
        if j[0] == 'move':
            d = math.hypot(x - j[1], y - j[2])
            if d >= j[3] - 0.01 or (j[4] > 0 and self.ray(0) < 0.25): done = True
            else: c.linear.x = 0.2 * j[4]
        elif j[0] == 'turn':
            e = (j[1] - th + math.pi) % (2 * math.pi) - math.pi
            if abs(e) < 0.03: done = True
            else: c.angular.z = max(-1.5, min(1.5, 3 * e))
        elif j[0] == 'goto':
            d = math.hypot(j[1] - x, j[2] - y)
            if d < 0.08: done = True
            else:
                e = (math.atan2(j[2] - y, j[1] - x) - th + math.pi) % (2 * math.pi) - math.pi
                c.linear.x = min(0.2, d) if abs(e) < 0.3 else 0.0; c.angular.z = max(-1.5, min(1.5, 3 * e))
        elif j[0] == 'wait':
            self.job = ('wait', j[1] - 1); done = j[1] <= 0
        if done:
            self.pub.publish(Twist()); self.job = None
            self.get_logger().info(f'✅ خلصت · أنا في ({x:.2f}, {y:.2f}) باصص {math.degrees(th):.0f}°')
            if not self.plan and not self.demo: self.get_logger().info('اكتب: ros2 topic pub /cmd_text std_msgs/msg/String "data: لف يمين 45 وامشي نص متر" --once')
            return
        self.pub.publish(c)


rclpy.init()
rclpy.spin(SayToRobot())
`}};_.kin={name:"موديل العجلتين (kinematics)",world:"empty",files:{"kin.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

R, B = 0.033, 0.160                 # نص قطر العجلة، والمسافة بين العجلتين (روبوت burger)


class Kinematics(Node):
    """روبوت بعجلتين بيتحكم في حاجتين بس: v (لقدام) و ω (يلف). كل عجلة سرعتها v ∓ ω·B/2.
    هنعمل 3 تجارب ونقيس على المكان الحقيقي (/ground_truth/odom): دايرة، ولف في المكان، ومحاولة نمشي على جنب."""
    def __init__(self):
        super().__init__('kinematics')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.tests = [('circle', 0.15, 0.0, 0.5, 2 * math.pi / 0.5), ('spin', 0.0, 0.0, 1.0, 2 * math.pi / 1.0), ('sideways', 0.0, 0.2, 0.0, 2.0)]
        self.pose = None; self.t0 = None; self.track = []
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def tick(self):
        if self.pose is None: return
        if not self.tests: self.pub.publish(Twist()); return
        name, v, vy, w, T = self.tests[0]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None:
            self.t0 = now; self.track = [self.pose]
            vl, vr = v - w * B / 2, v + w * B / 2
            self.get_logger().info(f'{name}: v={v} m/s sideways={vy} m/s ω={w} rad/s → left wheel {vl:.3f} m/s ({vl / R:.2f} rad/s), right {vr:.3f} m/s ({vr / R:.2f} rad/s)')
        if now - self.t0 < T:
            c = Twist(); c.linear.x = v; c.linear.y = vy; c.angular.z = w
            self.pub.publish(c); self.track.append(self.pose); return
        self.pub.publish(Twist())
        xs = [p[0] for p in self.track]; ys = [p[1] for p in self.track]
        (x0, y0, _), (x1, y1, _) = self.track[0], self.track[-1]
        if name == 'circle':
            d = ((max(xs) - min(xs)) + (max(ys) - min(ys))) / 2
            self.get_logger().info(f'   radius: v/ω says {v / w:.3f} m, the real circle {d / 2:.3f} m')
        else:
            self.get_logger().info(f'   it moved {math.hypot(x1 - x0, y1 - y0) * 100:.1f} cm')
        self.tests.pop(0); self.t0 = None


rclpy.init()
rclpy.spin(Kinematics())
`}};_.odom={name:"الـ odometry: أويلر ولا قوس؟",world:"empty",files:{"odom.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import JointState
from geometry_msgs.msg import Twist

R, B = 0.033, 0.160
RATES = (0.5, 0.05)                 # بنحدّث كل نص ثانية، وكل 50 ms: الفرق بين الطرق بيبان لما التحديث بطيء


def step(pose, dl, dr, how):
    """العجلة الشمال مشيت dl متر واليمين dr: الروبوت راح فين؟"""
    x, y, th = pose
    ds, dth = (dl + dr) / 2, (dr - dl) / B
    if how == 'euler':                                   # امشي في الاتجاه القديم، وبعدين لف
        return x + ds * math.cos(th), y + ds * math.sin(th), th + dth
    if how == 'mid':                                     # امشي في نص الزاوية (Runge-Kutta 2)
        return x + ds * math.cos(th + dth / 2), y + ds * math.sin(th + dth / 2), th + dth
    if abs(dth) < 1e-9: return x + ds * math.cos(th), y + ds * math.sin(th), th
    r = ds / dth                                         # قوس دايرة بالظبط
    return x + r * (math.sin(th + dth) - math.sin(th)), y - r * (math.cos(th + dth) - math.cos(th)), th + dth


class ThreeOdometries(Node):
    def __init__(self):
        super().__init__('three_odometries')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(JointState, '/joint_states', self.on_js, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.last = {}; self.lastUpd = {}; self.truth = None; self.p = {}; self.t0 = None
        self.create_timer(0.05, self.drive)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.truth = (p.x, p.y, 2 * math.atan2(q.z, q.w))
        if not self.p: self.p = {(dt, k): self.truth for dt in RATES for k in ('euler', 'mid', 'arc')}

    def on_js(self, m):
        now = self.get_clock().now().nanoseconds / 1e9
        if not self.p: return
        for dt in RATES:
            if dt not in self.last: self.last[dt] = list(m.position); self.lastUpd[dt] = now; continue
            if now - self.lastUpd[dt] < dt: continue
            dl, dr = (m.position[0] - self.last[dt][0]) * R, (m.position[1] - self.last[dt][1]) * R
            self.last[dt] = list(m.position); self.lastUpd[dt] = now
            for k in ('euler', 'mid', 'arc'): self.p[(dt, k)] = step(self.p[(dt, k)], dl, dr, k)

    def drive(self):
        if self.truth is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now
        t = now - self.t0
        if t < 12:                                       # تعرّج: لف يمين وشمال
            c = Twist(); c.linear.x = 0.2; c.angular.z = 1.6 * math.sin(0.8 * t); self.pub.publish(c); return
        self.pub.publish(Twist())
        if self.t0 > 0:
            tx, ty, _ = self.truth
            self.get_logger().info(f'truth: ({tx:.3f}, {ty:.3f})')
            for (dt, k), (x, y, th) in self.p.items():
                self.get_logger().info(f'every {dt:4.2f} s  {k:5s}: ({x:.3f}, {y:.3f})  error {math.hypot(x - tx, y - ty) * 100:5.1f} cm')
            self.t0 = -1e9


rclpy.init()
rclpy.spin(ThreeOdometries())
`}};_.gyro={name:"الـ gyro يصلّح الاتجاه",world:"empty",files:{"gyro.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import JointState, Imu
from geometry_msgs.msg import Twist

R, B = 0.033, 0.160
wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi


class GyroHelps(Node):
    """3 لفات حوالين مربع 1 متر. مرة الاتجاه من العجل بس، ومرة من الـ gyro (والمسافة من العجل).
    العجل بيزحلق شوية في كل لفة، فالاتجاه بيغلط، وغلط الاتجاه بيكبر غلط المكان مع كل متر."""
    def __init__(self):
        super().__init__('gyro_helps')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(JointState, '/joint_states', self.on_js, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.wheel = None; self.gyro = None; self.last = None
        self.bias = 0.0; self.calib = []; self.yaw = 0.0; self.imuT = None; self.lastYaw = 0.0                     # أول ثانيتين الروبوت واقف: بنقيس الـ bias بتاع الـ gyro
        self.truth = None; self.leg = 0; self.mode = 'go'; self.start = None
        self.create_timer(0.02, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.truth = (p.x, p.y, 2 * math.atan2(q.z, q.w))
        if self.wheel is None: self.wheel = list(self.truth); self.gyro = list(self.truth)

    def on_imu(self, m):
        if self.calib is not None: self.calib.append(m.angular_velocity.z)
        now = m.header.stamp.sec + m.header.stamp.nanosec * 1e-9
        if self.calib is None and self.imuT is not None: self.yaw += (m.angular_velocity.z - self.bias) * (now - self.imuT)   # 100 مرة في الثانية
        self.imuT = now

    def on_js(self, m):
        if self.wheel is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.last is None: self.last = list(m.position); self.lastT = now; return
        dl, dr = (m.position[0] - self.last[0]) * R, (m.position[1] - self.last[1]) * R
        dyaw = self.yaw - self.lastYaw; self.lastYaw = self.yaw
        self.last = list(m.position); self.lastT = now
        ds = (dl + dr) / 2
        for p, dth in ((self.wheel, (dr - dl) / B), (self.gyro, dyaw)):
            p[0] += ds * math.cos(p[2] + dth / 2); p[1] += ds * math.sin(p[2] + dth / 2); p[2] += dth

    def tick(self):
        if self.wheel is None: return
        c = Twist()
        if self.leg >= 12:                                  # 3 لفات × 4 أضلاع
            self.pub.publish(c)
            if self.mode != 'done':
                self.mode = 'done'; tx, ty, tth = self.truth
                for name, (x, y, th) in (('wheels only', self.wheel), ('wheels + gyro', self.gyro)):
                    self.get_logger().info(f'{name:13s}: heading error {math.degrees(wrap(th - tth)):6.1f}°   position error {math.hypot(x - tx, y - ty) * 100:5.1f} cm')
            return
        if self.calib is not None:                           # الـ gyro بيقول قيمة صغيرة حتى وهو واقف (bias)
            if len(self.calib) < 200: self.pub.publish(c); return
            self.bias = sum(self.calib) / len(self.calib); self.calib = None
            self.get_logger().info(f'gyro bias while standing still: {math.degrees(self.bias):.2f}°/s (that is {math.degrees(self.bias) * 60:.1f}° a minute, if you never correct it)')
        p = self.gyro                                        # بنسوق بالـ gyro، ونقارن الاتنين بالحقيقة
        if self.start is None: self.start = list(p)
        if self.mode == 'go':
            if math.hypot(p[0] - self.start[0], p[1] - self.start[1]) >= 1.0: self.mode = 'turn'; self.start = list(p)
            else: c.linear.x = 0.18
        else:
            e = wrap(self.start[2] + math.pi / 2 - p[2])
            if abs(e) < 0.01: self.mode = 'go'; self.leg += 1; self.start = None
            else: c.angular.z = max(-1.5, min(1.5, 4 * e))
        self.pub.publish(c)


rclpy.init()
rclpy.spin(GyroHelps())
`}};_.pose={name:"روح لمكان واتجاه (polar controller)",world:"empty",files:{"pose.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
K_RHO, K_ALPHA, K_BETA = 0.5, 1.5, -0.6       # لازم K_RHO > 0، و K_BETA < 0، و K_ALPHA > K_RHO (Siegwart)


class GoToPose(Node):
    """روح لنقطة وتقف بزاوية معينة، في حركة واحدة ناعمة (من غير «لف، امشي، لف»).
    ρ = المسافة للهدف، α = الهدف فين بالنسبة لقدام الروبوت، β = الزاوية اللي لسه محتاج يلفها في الآخر."""
    def __init__(self):
        super().__init__('go_to_pose')
        self.goals = [(3.0, 1.0, math.pi / 2), (4.5, 4.0, math.pi), (1.5, 4.5, -math.pi / 2), (1.0, 1.0, 0.0)]
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.t0 = None

    def on_odom(self, m):
        if not self.goals: self.pub.publish(Twist()); return
        p, q = m.pose.pose.position, m.pose.pose.orientation
        x, y, th = p.x, p.y, 2 * math.atan2(q.z, q.w)
        gx, gy, gth = self.goals[0]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now
        rho = math.hypot(gx - x, gy - y)
        alpha = wrap(math.atan2(gy - y, gx - x) - th)
        beta = wrap(gth - th - alpha)
        if rho < 0.03 and abs(wrap(gth - th)) < 0.05:
            self.get_logger().info(f'reached ({gx}, {gy}, {math.degrees(gth):.0f}°) in {now - self.t0:.1f} s · off by {rho * 100:.1f} cm and {math.degrees(wrap(gth - th)):.1f}°')
            self.goals.pop(0); self.t0 = None; self.pub.publish(Twist()); return
        v = K_RHO * rho
        w = K_ALPHA * alpha + K_BETA * beta
        if abs(alpha) > math.pi / 2: v = -v                 # الهدف ورا: ارجع لورا بدل ما تلف كتير
        c = Twist(); c.linear.x = max(-0.22, min(0.22, v)); c.angular.z = max(-2.0, min(2.0, w))
        self.pub.publish(c)


rclpy.init()
rclpy.spin(GoToPose())
`}};_.pursuit={name:"Pure Pursuit: قد إيه تبص لقدام؟",world:"empty",files:{"pursuit.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist, PoseStamped

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
PATH = [(0.6 + i * 0.02, 3.0 + 1.0 * math.sin((i * 0.02) * 1.4)) for i in range(240)]   # موجة sin طولها 4.8 متر
V = 0.18


class PurePursuit(Node):
    """Pure Pursuit: بص على نقطة على المسار قدامك بمسافة L (lookahead)، ولف على قوس يوصلك ليها: κ = 2·sin(α) / L.
    هنجرّب 3 قيم لـ L، ونقيس بُعد الروبوت الحقيقي عن المسار (cross-track error)."""
    def __init__(self):
        super().__init__('pure_pursuit')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.tries = [0.15, 0.4, 0.8]; self.err = []; self.t0 = None; self.i = 0; self.ready = 0
        self.create_timer(0.05, self.tick)
        self.pose = None

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def start(self):
        s = PoseStamped(); s.pose.position.x, s.pose.position.y = PATH[0]
        th = math.atan2(PATH[1][1] - PATH[0][1], PATH[1][0] - PATH[0][0]) + 0.3      # بادئ مايل شوية عن المسار
        s.pose.orientation.z, s.pose.orientation.w = math.sin(th / 2), math.cos(th / 2)
        self.reset.publish(s); self.i = 0; self.err = []; self.ready = 10

    def tick(self):
        if self.pose is None: return
        if not self.tries: self.pub.publish(Twist()); return
        if self.t0 is None: self.start(); self.t0 = self.get_clock().now().nanoseconds / 1e9; return
        if self.ready: self.ready -= 1; self.pub.publish(Twist()); return
        L = self.tries[0]; x, y, th = self.pose
        # أقرب نقطة على المسار (بندوّر قدام آخر نقطة بس)، و ده الـ cross-track error
        near = min(range(self.i, min(self.i + 40, len(PATH))), key=lambda k: math.hypot(PATH[k][0] - x, PATH[k][1] - y))
        self.i = near; self.err.append(math.hypot(PATH[near][0] - x, PATH[near][1] - y))
        j = near
        while j < len(PATH) - 1 and math.hypot(PATH[j][0] - x, PATH[j][1] - y) < L: j += 1
        if near >= len(PATH) - 3:
            t = self.get_clock().now().nanoseconds / 1e9 - self.t0
            self.get_logger().info(f'lookahead {L:.2f} m: average error {sum(self.err) / len(self.err) * 100:4.1f} cm, worst {max(self.err) * 100:4.1f} cm, {t:.1f} s')
            self.tries.pop(0); self.t0 = None; self.pub.publish(Twist()); return
        alpha = wrap(math.atan2(PATH[j][1] - y, PATH[j][0] - x) - th)
        c = Twist(); c.linear.x = V; c.angular.z = max(-2.5, min(2.5, V * 2 * math.sin(alpha) / L))
        self.pub.publish(c)


rclpy.init()
rclpy.spin(PurePursuit())
`}};_.limits={name:"حدود سرعة العجل",world:"empty",files:{"limits.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

B = 0.160
WHEEL_MAX = 0.22                     # أقصى سرعة لكل عجلة (m/s)


def clip_each(v, w):                 # الغلط الشائع: كل عجلة تتقص لوحدها
    vl, vr = v - w * B / 2, v + w * B / 2
    vl, vr = max(-WHEEL_MAX, min(WHEEL_MAX, vl)), max(-WHEEL_MAX, min(WHEEL_MAX, vr))
    return (vl + vr) / 2, (vr - vl) / B


def scale_both(v, w):                # الصح: صغّر الاتنين بنفس النسبة، فالانحناء (ω/v) يفضل زي ما هو
    vl, vr = v - w * B / 2, v + w * B / 2
    k = max(1.0, abs(vl) / WHEEL_MAX, abs(vr) / WHEEL_MAX)
    return v / k, w / k


class Limits(Node):
    """الأمر: v = 0.2 و ω = 1.5، يعني دايرة نص قطرها v/ω = 13 سم. بس العجلة اليمين محتاجة 0.32 m/s وأقصاها 0.22.
    نقص الأمر بطريقتين، ونقيس الدايرة الحقيقية اللي الروبوت عملها."""
    def __init__(self):
        super().__init__('limits')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.tries = [('clip each wheel', clip_each), ('scale both', scale_both)]; self.pose = None; self.t0 = None; self.track = []
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y)

    def tick(self):
        if self.pose is None: return
        if not self.tries: self.pub.publish(Twist()); return
        name, f = self.tries[0]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now; self.track = []
        v, w = f(0.2, 1.5)
        if now - self.t0 < 2 * math.pi / w + 0.5:
            c = Twist(); c.linear.x = v; c.angular.z = w; self.pub.publish(c); self.track.append(self.pose); return
        xs = [p[0] for p in self.track[10:]]; ys = [p[1] for p in self.track[10:]]
        r = ((max(xs) - min(xs)) + (max(ys) - min(ys))) / 4
        self.get_logger().info(f'{name:15s}: v={v:.3f} ω={w:.3f} → circle radius {r * 100:.1f} cm (wanted {0.2 / 1.5 * 100:.1f} cm)')
        self.tries.pop(0); self.t0 = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Limits())
`}};_.calib={name:"معايرة المشي المستقيم",world:"empty",files:{"calib.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist, PoseStamped

T = 8.0                              # كل تجربة: 8 ثواني على خط مستقيم بسرعة 0.2


class Calib(Node):
    """معايرة: العجلتين مش متطابقتين، فالأمر "امشي مستقيم" بيطلع قوس. نمشي، نقيس الانحراف من الحقيقة (ground truth)،
    نحسب trim (ω صغيرة بتعوّض)، ونعيد. 3 جولات: من غير تعويض، بعد أول تعويض، بعد التاني."""
    def __init__(self):
        super().__init__('calib')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.trim = 0.0; self.run = 0; self.t0 = None; self.pose = None; self.wait = 0
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def tick(self):
        if self.pose is None or self.run >= 3: self.pub.publish(Twist()); return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None:
            s = PoseStamped(); s.pose.position.x, s.pose.position.y = 0.5, 2.0; s.pose.orientation.w = 1.0
            self.reset.publish(s); self.t0 = now; self.wait = 10; return
        if self.wait: self.wait -= 1; self.t0 = now; self.pub.publish(Twist()); return
        if now - self.t0 < T:
            c = Twist(); c.linear.x = 0.2; c.angular.z = self.trim; self.pub.publish(c); return
        x, y, th = self.pose
        self.get_logger().info(f'run {self.run + 1}: trim {self.trim:+.4f} rad/s → went {x - 0.5:.2f} m, sideways {y - 2.0:+.3f} m, heading {math.degrees(th):+.1f}°')
        self.trim -= th / T          # الانحراف في الاتجاه ÷ الزمن = قد إيه الروبوت بيلف لوحده
        self.run += 1; self.t0 = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Calib())
`}};_.turn={name:"لف 90°: P ولا PD؟",world:"empty",files:{"turn.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import Imu
from geometry_msgs.msg import Twist

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
TRIES = [('P  Kp=2', 2.0, 0.0), ('P  Kp=6', 6.0, 0.0), ('PD Kp=6 Kd=0.5', 6.0, 0.5)]


class Turn(Node):
    """لف 90° في مكانك، 4 مرات، بتلات متحكمات. الـ P بياخد الغلط في الاتجاه، والـ D بياخد سرعة اللف من الـ gyro.
    بنقيس من الحقيقة (/ground_truth/odom): أقصى تعدية (overshoot)، والوقت لحد ما يستقر جوه ±2°."""
    def __init__(self):
        super().__init__('turn_pd')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.th = None; self.truth = None; self.rate = 0.0
        self.k = 0; self.turn = 0; self.goal = None; self.t0 = None; self.over = []; self.settle = []; self.peak = 0; self.inside = None
        self.create_timer(0.02, self.tick)                # 50 مرة في الثانية

    def on_odom(self, m): q = m.pose.pose.orientation; self.th = 2 * math.atan2(q.z, q.w)
    def on_truth(self, m): q = m.pose.pose.orientation; self.truth = 2 * math.atan2(q.z, q.w)
    def on_imu(self, m): self.rate = m.angular_velocity.z

    def tick(self):
        if self.th is None or self.truth is None: return
        if self.k >= len(TRIES): self.pub.publish(Twist()); return
        name, kp, kd = TRIES[self.k]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.goal is None: self.goal = wrap(self.th + math.pi / 2); self.goalT = wrap(self.truth + math.pi / 2); self.t0 = now; self.peak = 0; self.inside = None
        e = wrap(self.goal - self.th)
        c = Twist(); c.angular.z = kp * e - kd * self.rate     # D على القراية: سرعة اللف من الـ gyro
        self.pub.publish(c)
        eT = math.degrees(wrap(self.truth - self.goalT))      # موجبة = عدّى الهدف
        self.peak = max(self.peak, eT)
        if abs(eT) < 2: self.inside = self.inside or now
        else: self.inside = None
        if now - self.t0 > 3.0:
            self.over.append(self.peak); self.settle.append((self.inside or now) - self.t0)
            self.turn += 1; self.goal = None
            if self.turn == 4:
                self.get_logger().info(f'{name:15s}: overshoot {sum(self.over) / 4:4.1f}°, settles in {sum(self.settle) / 4:.2f} s')
                self.k += 1; self.turn = 0; self.over = []; self.settle = []


rclpy.init()
rclpy.spin(Turn())
`}};_.relay={name:"ضبط أوتوماتيك بالـ relay (Ziegler–Nichols)",world:"empty",files:{"relay.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import Imu
from geometry_msgs.msg import Twist

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
D = 1.5                                            # قوة الـ relay: ω = +D أو −D


class Relay(Node):
    """ضبط أوتوماتيك (Åström–Hägglund 1984): بدل ما تزوّد Kp لحد ما يتذبذب، حط «relay»: لو الاتجاه أقل من الهدف لف بـ +D،
    لو أكتر لف بـ −D. الروبوت بيتذبذب لوحده، ومن ارتفاع الذبذبة (a) وزمنها (Tu) بنحسب Ku = 4D/(πa).
    بعدين قواعد Ziegler–Nichols بتدّينا Kp و Kd، ونجرّبهم على لفة 90°."""
    def __init__(self):
        super().__init__('relay_tune')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.th = None; self.truth = None; self.rate = 0.0; self.ref = None; self.sign = 1
        self.flips = []; self.hi = -9; self.lo = 9; self.peaks = []; self.mode = 'relay'; self.t0 = None
        self.create_timer(0.02, self.tick)

    def on_odom(self, m): q = m.pose.pose.orientation; self.th = 2 * math.atan2(q.z, q.w)
    def on_truth(self, m): q = m.pose.pose.orientation; self.truth = 2 * math.atan2(q.z, q.w)
    def on_imu(self, m): self.rate = m.angular_velocity.z

    def tick(self):
        if self.th is None or self.truth is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.ref is None: self.ref = self.th
        if self.mode == 'relay':
            e = wrap(self.ref - self.th)
            s = 1 if e > 0 else -1
            if s != self.sign:                       # الـ relay قلب: نسجّل الوقت وأعلى وأوطى نقطة في النص اللي فات
                self.flips.append(now); self.sign = s
                if len(self.flips) > 2: self.peaks.append(self.hi - self.lo); self.hi, self.lo = -9, 9
            self.hi = max(self.hi, -e); self.lo = min(self.lo, -e)
            c = Twist(); c.angular.z = D * s; self.pub.publish(c)
            if len(self.flips) >= 12:                # 6 دورات، ونسيب أول دورتين
                a = sum(self.peaks[2:]) / len(self.peaks[2:]) / 2                 # نص المسافة من القمة للقاع
                Tu = (self.flips[-1] - self.flips[3]) / ((len(self.flips) - 4) / 2)
                self.Ku = 4 * D / (math.pi * a); self.Tu = Tu
                self.get_logger().info(f'relay: swings ±{math.degrees(a):.1f}° every {Tu:.2f} s → Ku = {self.Ku:.1f}, Tu = {Tu:.2f} s')
                self.sets = [('Ziegler–Nichols PD', 0.8 * self.Ku, 0.1 * self.Ku * Tu),       # Kp = 0.8 Ku، Kd = Kp·Tu/8
                             ('ZN «no overshoot»', 0.2 * self.Ku, 0.066 * self.Ku * Tu)]
                self.mode = 'test'; self.turns = 0; self.goal = None; self.pub.publish(Twist())
            return
        if self.mode == 'test':
            name, self.kp, self.kd = self.sets[0]
            if self.goal is None:
                self.goal = wrap(self.th + math.pi / 2); self.goalT = wrap(self.truth + math.pi / 2); self.t0 = now; self.peak = 0; self.inside = None
            c = Twist(); c.angular.z = self.kp * wrap(self.goal - self.th) - self.kd * self.rate; self.pub.publish(c)
            eT = math.degrees(wrap(self.truth - self.goalT)); self.peak = max(self.peak, eT)
            self.inside = (self.inside or now) if abs(eT) < 2 else None
            if now - self.t0 > 3:
                self.res = getattr(self, 'res', []) + [(self.peak, (self.inside or now) - self.t0)]
                self.turns += 1; self.goal = None
                if self.turns == 3:
                    o = sum(r[0] for r in self.res) / 3; t = sum(r[1] for r in self.res) / 3
                    self.get_logger().info(f'{name:19s} Kp = {self.kp:5.2f}, Kd = {self.kd:.3f}: overshoot {o:4.1f}°, settles in {t:.2f} s')
                    self.sets.pop(0); self.turns = 0; self.res = []
                    if not self.sets: self.mode = 'done'; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Relay())
`}};_.linepd={name:"متتبّع خط بـ PD: إيه اللي بيحدد السرعة؟",world:"line",files:{"linepd.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from std_msgs.msg import UInt8MultiArray
from geometry_msgs.msg import Twist, PoseStamped

TRACK = [(1, 1), (5, 1), (5.6, 1.6), (5.6, 2.4), (5, 3), (1, 3), (0.4, 2.4), (0.4, 1.6), (1, 1)]
TRIES = [('P  at 0.15', 0.15, 3.0, 0.0, False), ('P  at 0.22', 0.22, 3.0, 0.0, False), ('PD at 0.22', 0.22, 6.0, 0.4, False), ('PD + slow down', 0.22, 6.0, 0.4, True)]


def off_track(x, y):                       # أقرب مسافة من الروبوت للخط (من الحقيقة)
    best = 9
    for (ax, ay), (bx, by) in zip(TRACK, TRACK[1:]):
        dx, dy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(ax + t * dx - x, ay + t * dy - y))
    return best


class LinePD(Node):
    """3 حساسات بس (0 أو 1)، بس نعمل منهم رقم: الغلط e من −1 (الخط يمين) لـ +1 (الخط شمال)، و ±2 لو ضاع.
    P: ω = Kp·e. PD: نزوّد Kd·(تغيّر e في الثانية). بنمشي 6.5 متر (نص التراك، فيه 4 كورنرات)، ونجرّب: P بطيء، و P سريع، و PD سريع، و PD سريع بيهدّي في الكورنر."""
    def __init__(self):
        super().__init__('line_pd')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(UInt8MultiArray, '/line_sensors', self.on_line, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.e = 0.0; self.lastE = 0.0; self.lastT = None; self.pos = None; self.run = None; self.wait = 0
        self.create_timer(0.02, self.tick)

    def on_truth(self, m): self.pos = (m.pose.pose.position.x, m.pose.pose.position.y)

    def on_line(self, m):
        left, mid, right = m.data
        if left and mid: self.e = 0.5
        elif right and mid: self.e = -0.5
        elif left: self.e = 1.0
        elif right: self.e = -1.0
        elif mid: self.e = 0.0
        else: self.e = 2.0 if self.e > 0 else -2.0       # ضاع: افتكر كان فين
        self.lost = getattr(self, 'lost', 0) + (not (left or mid or right))

    def tick(self):
        if self.pos is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.run is None:
            if not TRIES: self.pub.publish(Twist()); return
            s = PoseStamped(); s.pose.position.x, s.pose.position.y = 1.6, 1.0; s.pose.orientation.w = 1.0
            self.reset.publish(s); self.wait = 15; self.run = TRIES.pop(0); self.dist = 0; self.last = None; self.errs = []; self.lost = 0; self.t0 = now; return
        if self.wait: self.wait -= 1; self.t0 = now; self.last = self.pos; self.lastE = self.e; self.lastT = now; self.pub.publish(Twist()); return
        name, v, kp, kd, slow = self.run
        raw = (self.e - self.lastE) / max(1e-3, now - self.lastT); self.lastE = self.e; self.lastT = now
        self.de = 0.7 * getattr(self, 'de', 0.0) + 0.3 * raw          # D من غير فلتر بيبقى نبضات: low-pass
        de = self.de
        if slow: v = v * (1 - 0.35 * abs(self.e))                     # الغلط كبير = كورنر: هدّي
        c = Twist(); c.linear.x = v; c.angular.z = max(-2.84, min(2.84, kp * self.e + kd * de)); self.pub.publish(c)
        self.dist += math.hypot(self.pos[0] - self.last[0], self.pos[1] - self.last[1]); self.last = self.pos
        self.errs.append(off_track(*self.pos))
        if self.dist > 6.5 or now - self.t0 > 60:
            self.get_logger().info(f'{name:15s}: {now - self.t0:4.1f} s, off the line {sum(self.errs) / len(self.errs) * 100:3.1f} cm on average, worst {max(self.errs) * 100:4.1f} cm, line lost {self.lost} times')
            self.run = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(LinePD())
`}};const ks={teleop:{icon:"🎮",level:1,desc:"سوق بالأسهم، واكتب أوامر ros2 في التيرمنال، وnode بتحذّرك قبل ما تخبط.",look:"rqt_graph و ros2 topic echo /odom"},avoid:{icon:"🚧",level:1,desc:"الروبوت بيمشي، ولو فيه حاجة قدامه في الليزر بيلف.",look:"RViz: نقط الـ LaserScan"},line:{icon:"➖",level:1,desc:"3 حساسات تحت الروبوت بتشوف الخط الأسود، والروبوت بيمشي عليه.",look:"ros2 topic echo /line_sensors"},pid:{icon:"🎯",level:2,desc:"P و I و D على المسافة من الحيطة. غيّر المعاملات من التيرمنال وشوف الفرق في الرسم.",look:"rqt_plot: /distance_error"},wall:{icon:"🧱",level:2,desc:"يمشي والحيطة على يمينه على بعد ثابت، بشعاعين ليزر للمسافة والزاوية.",look:"ros2 param set /wall_follower ka 0.0"},goal:{icon:"📍",level:2,desc:"يروح لأربع نقط بالـ odometry. هل وصل فعلًا؟",look:"RViz مع Ground truth"},safety:{icon:"🛑",level:2,desc:"سوّاق متهوّر، و node أمان في النص بتفرمل قبل الخبطة. ملفين = برنامجين.",look:"rqt_graph: /cmd_vel_raw ← → /cmd_vel"},patrol:{icon:"🔁",level:2,desc:"دورية على ممرات المخزن ووقفة عند كل نقطة، لفة ورا لفة.",look:"RViz: الـ odometry بتبعد عن الحقيقة"},team:{icon:"🗺",level:3,desc:"اتنين nodes مع بعض: واحدة بتسوق، والتانية بترسم المسار والعوائق القريبة في RViz.",look:"RViz: Path و Marker"},mecanum:{icon:"🛞",level:2,desc:"روبوت بـ 4 عجل mecanum: يمشي جنب ومايل من غير ما يلف، ويلف حوالين نقطة وهو باصص لها. وبيطبع سرعة كل عجلة.",look:"rqt_plot: linear.x و linear.y"},ekf:{icon:"🎯",level:3,desc:"EKF بيدمج سرعة العجل والـ gyro والليزر على خريطة الأوضة. الـ odometry بتبعد، والـ EKF لأ.",look:"rqt_plot: /ekf/error و /odom_error"},mcl:{icon:"🎲",level:3,desc:"Particle filter: 400 تخمين في المتاهة، وبعد كام لفة كلهم بيتجمعوا عند الروبوت الحقيقي.",look:"RViz: الـ Marker البرتقاني (الجزيئات)"},mapping:{icon:"🗺",level:3,desc:"occupancy grid: كل شعاع ليزر بيقول «هنا فاضي» و«هنا حيطة». بالـ odometry الخريطة بتتلخبط، وبالحقيقة لأ.",look:"RViz: Map"},icp:{icon:"🧩",level:3,desc:"ICP: كل scan بيتركّب على اللي قبله، فالروبوت بيعرف اتحرك قد إيه من الليزر بدل العجل.",look:"rqt_plot: /icp_error و /odom_error"},slam:{icon:"🧭",level:3,desc:"SLAM صغير: بيبني الخريطة ويصلّح مكانه عليها في نفس الوقت.",look:"RViz: Map و Path"},astar:{icon:"⭐",level:3,desc:"A* بيخطط أقصر طريق آمن على خريطة المخزن (ومقارنة بـ Dijkstra)، و pure pursuit يمشي عليه.",look:"RViz: Path و Map"},nav2:{icon:"🧭",level:3,desc:"Nav2 صغير: action و costmap بطبقتين و A* و pure pursuit. الخريطة مافيهاش البراميل، والروبوت بيكتشفهم ويخطط تاني.",look:"RViz: Path و Map"},bc:{icon:"🧑‍🏫",level:3,desc:"المدرّس (wall follower) بيسوق دقيقة ونص، وشبكة عصبية صغيرة بتتعلم منه وبعدين بتسوق لوحدها. وفيه DAgger.",look:"output: الفرق عن المدرّس والخبطات"},qlearn:{icon:"🏆",level:3,desc:"Q-learning: الروبوت بيجرب ويخبط ويتعلم. بعد كام دقيقة بيمشي مسافات أطول من غير ما يخبط.",look:"output: خطوات قبل الخبطة"},lang:{icon:"🗣",level:3,desc:"اكتب للروبوت جملة بالعربي أو الإنجليزي: بيقسمها لمهارات (امشي، لف، دوّر على مكان فاضي، ارجع البيت)، ويسأل الليزر قبل كل مهارة «أقدر؟».",look:"output: الخطة وكل مهارة اتنفذت"},action:{icon:"📦",level:3,desc:"Action server بواجهة Nav2 و client بيبعت 3 أهداف، ويلغي واحد في النص.",look:"ros2 action list والـ output"},kin:{icon:"🛞",level:2,desc:"v و ω ← سرعة كل عجلة، ودايرة نص قطرها v/ω. الروبوت مايقدرش يمشي جنب.",look:"RViz مع Ground truth"},odom:{icon:"📏",level:3,desc:"نفس الـ ticks بتلات طرق تكامل (Euler و midpoint و arc)، وبمعدّلين. الغلط بيكبر مع الـ dt.",look:"output: الغلط بالسنتي لكل طريقة"},gyro:{icon:"🧭",level:3,desc:"مربع 3 لفات: الاتجاه من العجل بيبعد، ومن الـ gyro (بعد معايرة الـ bias) بيفضل مظبوط.",look:"rqt_plot: /imu"},pose:{icon:"📍",level:3,desc:"متحكم ρ و α و β: يوصل للنقطة وهو باصص في اتجاه معيّن، ويرجع لورا لو الهدف وراه.",look:"RViz مع Ground truth"},pursuit:{icon:"🎯",level:3,desc:"مسار موجة و3 قيم lookahead. قريب = دقيق، بعيد = ناعم بس بيقطع المنحنيات.",look:"output: الـ cross-track error"},limits:{icon:"⚖️",level:2,desc:"الأمر أكبر من قدرة العجلة: تقص كل عجلة لوحدها (الدايرة تكبر) ولا تصغّر الاتنين بنفس النسبة (نفس الدايرة)؟",look:"output: نص قطر الدايرة"},calib:{icon:"🔧",level:2,desc:"الروبوت بيميل وهو ماشي مستقيم. نقيس الميل ونحسب trim، ونعيد لحد ما يمشي مستقيم.",look:"output: الانحراف في كل جولة"},turn:{icon:"↪️",level:2,desc:"تلات متحكمات للاتجاه: P هادي، و P قوي بيعدّي الهدف، و PD بالـ gyro بيفرمل قبل ما يوصل.",look:"output: الـ overshoot وزمن الاستقرار"},relay:{icon:"🔁",level:3,desc:"الروبوت بيتذبذب لوحده حوالين الهدف، ومن الذبذبة بنحسب Ku و Tu، وبعدين Kp و Kd بقواعد Ziegler–Nichols.",look:"output: Ku و Tu والنتيجة"},linepd:{icon:"🏁",level:3,desc:"3 حساسات بس. P بطيء، و P سريع، و PD سريع، و PD بيهدّي في الكورنر: مين بيفضل على الخط؟",look:"output: البعد عن الخط من الحقيقة"}},l=e=>document.getElementById(e),D=e=>{const s=l("toast");s.textContent=e,s.hidden=!1,clearTimeout(D.t),D.t=setTimeout(()=>{s.hidden=!0},2600)};if(!self.crossOriginIsolated&&"serviceWorker"in navigator&&location.protocol!=="file:"){let e=!1;try{e=sessionStorage.getItem("coi-tried-sim")==="1"}catch{}if(!e){try{sessionStorage.setItem("coi-tried-sim","1")}catch{}navigator.serviceWorker.register("/coi-sw.js",{scope:"/"}).then(s=>{s.active&&!navigator.serviceWorker.controller?location.reload():navigator.serviceWorker.ready.then(()=>location.reload())}).catch(()=>{})}}const _e=!!self.crossOriginIsolated;document.documentElement.classList.add("labDark");const Ve=()=>{if(innerWidth<=900){l("sim").style.height="";return}l("sim").style.height=Math.max(620,innerHeight-l("sim").getBoundingClientRect().top-scrollY)+"px"};Ve();addEventListener("resize",Ve);let Je="/vendor/pyodide/";{const e=new URLSearchParams(location.search).get("pyo");e&&/^\/[^/]/.test(e)&&(Je=location.origin+e.replace(/\/?$/,"/"))}const Ts=(e,s,t,o)=>[[e,s,e+t,s],[e+t,s,e+t,s+o],[e+t,s+o,e,s+o],[e,s+o,e,s]],X=(e,s)=>Ts(0,0,e,s),Ee={empty:{name:"غرفة فاضية",size:[6,6],walls:X(6,6),boxes:[],cylinders:[],balls:[],lines:[],start:[1,1,0]},corridor:{name:"ممر فيه لفّات",size:[8,5],walls:[...X(8,5),[0,1.2,6.2,1.2],[1.8,2.5,8,2.5],[0,3.8,6.2,3.8]],boxes:[],cylinders:[],balls:[],lines:[],start:[.6,.6,0]},maze:{name:"متاهة",size:[6,6],walls:[...X(6,6),[1.5,0,1.5,4.5],[3,1.5,3,6],[4.5,0,4.5,4.5],[1.5,4.5,2.4,4.5],[3.6,1.5,4.5,1.5]],boxes:[],cylinders:[],balls:[],lines:[],start:[.7,.7,Math.PI/2],goal:[5.3,5.3]},warehouse:{name:"مخزن",size:[10,8],walls:X(10,8),boxes:[[1.5,1.5,2.5,.6],[1.5,3.7,2.5,.6],[1.5,5.9,2.5,.6],[5.5,1.5,3,.6],[5.5,3.7,3,.6],[5.5,5.9,3,.6]],cylinders:[[4.8,4,.15],[9,.8,.2],[.6,7.2,.2]],balls:[],lines:[],start:[.6,.6,0]},arena:{name:"ملعب كورة",size:[5,4],walls:X(5,4),boxes:[],cylinders:[[1.2,2.8,.12],[3.8,1.1,.12]],balls:[[3.2,2.4,.05,"#FF8A1F"]],lines:[],start:[.8,.8,0]},line:{name:"تراك خط أسود",size:[6,4],walls:X(6,4),boxes:[],cylinders:[],balls:[],lines:[[[1,1],[5,1],[5.6,1.6],[5.6,2.4],[5,3],[1,3],[.4,2.4],[.4,1.6],[1,1]]],start:[1.6,1,0]}},ie={burger:{radius:.105,lidar:{x:-.032,range_max:3.5},sonar:{x:.09}},fast:{radius:.12,lidar:{x:0,range_max:8},sonar:{x:.11}},mecanum:{radius:.14,mec:!0,lidar:{x:0,range_max:6},sonar:{x:.13}}};let ge={};try{ge=JSON.parse(localStorage.getItem("robosim-worlds")||"{}")}catch{}const Ae=()=>({...Ee,...Object.fromEntries(Object.entries(ge).map(([e,s])=>["my:"+e,s]))});let U="warehouse",m=structuredClone(Ee[U]),b={},R=null;try{const e=JSON.parse(localStorage.getItem("robosim-files")||"null");e&&Object.keys(e).length&&(b=e)}catch{}Object.keys(b).length||(b={..._.avoid.files});R=Object.keys(b)[0];const Ne=vs(l("editor"),{doc:b[R],onRun:()=>ts(),onChange:e=>{b[R]=e,oe()}}),oe=()=>{try{localStorage.setItem("robosim-files",JSON.stringify(b))}catch{}};function ne(e){Ne.view.dispatch({changes:{from:0,to:Ne.view.state.doc.length,insert:e}})}function V(){const e=l("ftabs");e.innerHTML="";for(const t of Object.keys(b)){const o=document.createElement("button");o.className=t===R?"on":"",o.innerHTML="🐍 "+t+(Object.keys(b).length>1?'<span class="x" title="امسح الملف">✕</span>':""),o.onclick=r=>{if(r.target.classList.contains("x")){confirm("أمسح "+t+"؟")&&(delete b[t],R===t&&(R=Object.keys(b)[0]),ne(b[R]),oe(),V());return}R=t,ne(b[t]),V()},o.ondblclick=()=>{const r=prompt("اسم الملف",t);if(!r||r===t||b[r])return;const n=/\.py$/.test(r)?r:r+".py";b[n]=b[t],delete b[t],R=n,oe(),V()},e.appendChild(o)}const s=document.createElement("button");s.textContent="＋ node",s.title="ملف جديد = برنامج ROS 2 جديد",s.onclick=()=>{let t=1;for(;b["node"+t+".py"];)t++;const o="node"+t+".py";b[o]=`import rclpy
from rclpy.node import Node


class MyNode(Node):
    def __init__(self):
        super().__init__('node${t}')
        self.create_timer(1.0, self.tick)

    def tick(self):
        self.get_logger().info('hello from node${t}')


rclpy.init()
rclpy.spin(MyNode())
`,R=o,ne(b[o]),oe(),V()},e.appendChild(s)}V();function Ss(e){const s=_[e];s&&(E&&Ce(),b={...s.files},R=Object.keys(b)[0],ne(b[R]),oe(),V(),Ze(s.world),s.plots&&(j.length=0,j.push(...s.plots)),D("✨ "+s.name+": دوس ▶ شغّل"))}const Ns={1:"🟢 مبتدئ",2:"🟡 متوسط",3:"🔴 متقدم"};function Ue(){let e="";for(const s of[1,2,3]){e+=`<div class="exLvl">${Ns[s]}</div>`;for(const[t,o]of Object.entries(ks).filter(([,r])=>r.level===s)){const r=_[t],n=Ae()[r.world];e+=`<button class="exCard" data-k="${t}"><span class="t"><span class="ic">${o.icon}</span>${r.name}</span><span class="d">${o.desc}</span>
        <span class="m"><span>🌍 ${n?n.name:r.world}</span><span dir="ltr">${Object.keys(r.files).length} × .py</span></span><span class="lk">👀 ${o.look}</span></button>`}}l("exGrid").innerHTML=e,l("exGrid").querySelectorAll(".exCard").forEach(s=>s.onclick=()=>{l("exDlg").close(),Ss(s.dataset.k)})}l("exBtn").onclick=()=>{Ue(),l("exDlg").showModal()};l("exClose").onclick=()=>l("exDlg").close();l("exDlg").addEventListener("click",e=>{e.target===l("exDlg")&&l("exDlg").close()});function Qe(){const e=l("worldSel");e.innerHTML="";for(const[s,t]of Object.entries(Ae()))e.insertAdjacentHTML("beforeend",`<option value="${s}">${s.startsWith("my:")?"⭐ ":""}${t.name}</option>`);e.value=U}function Ze(e){const s=Ae()[e];s&&(U=e,m=structuredClone(s),l("worldSel").value=e,Q=[],we=[],w=null,Z(),z&&He(),je())}{const e=new URLSearchParams(location.search).get("ex");e&&_[e]&&(b={..._[e].files},R=Object.keys(b)[0],ne(b[R]),V(),U=_[e].world,m=structuredClone(Ee[U]),_[e].robot&&(l("robotSel").value=_[e].robot))}Qe();l("worldSel").onchange=()=>{E&&Ce(),Ze(l("worldSel").value)};let me=null,Me=!1,E=!1,le=null,$e=null,$=null,w=null,Q=[],we=[],N=null,re={},ze=[],qe=[],Fe={};const ye=[];function H(e){E&&(ye.push(JSON.stringify(e)),es())}function es(){if(!$||!ye.length)return;const e=new Int32Array($,0,2);if(Atomics.load(e,0)!==0)return;const s=new TextEncoder().encode(ye.shift());new Uint8Array($,8,s.length).set(s),Atomics.store(e,1,s.length),Atomics.store(e,0,1),Atomics.notify(new Int32Array($,0,1),0)}setInterval(es,15);function Ps(){_e&&(le=new SharedArrayBuffer(12),$e=new SharedArrayBuffer(16384),$=new SharedArrayBuffer(65536)),me=new Worker(new URL("/assets/py-worker-r1f8Rvp3.js",import.meta.url),{type:"module"}),me.onmessage=e=>{const s=e.data;if(s.type==="ready"){Me=!0,l("runBtn").disabled=!1,ce(_e?"جاهز":"جاهز (من غير SharedArrayBuffer: التيرمنال والإيقاف المؤقت مش هيشتغلوا)");return}if(s.type==="fail"){ce("مقدرناش نحمّل بايثون");return}if(s.type==="out"){Ge(s.s,s.err);return}if(s.type==="simterm"){J(s.s);return}if(s.type==="simframe"){Ls(JSON.parse(s.s));return}s.type==="done"&&(E=!1,os(),ss(),ce(s.error?"وقف بغلطة":"وقف"),s.error&&!/KeyboardInterrupt/.test(s.error.msg)&&Ge(`
`+s.error.msg.split(`
`).slice(-6).join(`
`)+`
`,!0))},me.postMessage({type:"init",url:Je,ctl:le,inp:$e,sim:$})}Ps();const ce=e=>{l("status").textContent=e};function ss(){l("runBtn").disabled=E||!Me,l("stopBtn").disabled=!E,l("pauseBtn").disabled=l("stepBtn").disabled=!E||!_e}function ts(){if(!Me||E)return;b[R]=Ne.get(),oe();const e={...m},s=`import robo_sim, json
robo_sim.launch(json.loads(${JSON.stringify(JSON.stringify(b))}), world=json.loads(${JSON.stringify(JSON.stringify(e))}), robot=${JSON.stringify(l("robotSel").value)}, rtf=${+l("rtf").value})
`;E=!0,se=!1,l("pauseBtn").textContent="⏸",Q=[],we=[],N=null,ze=[],qe=[],Fe={},re={},j.forEach(t=>re[t]=[]),l("out").textContent="",J(`
# ▶ `+Object.keys(b).join(" + ")+" · العالم: "+m.name+`
`),le&&(new Uint8Array(le,0,1)[0]=0),os(),me.postMessage({type:"run",code:s}),ss(),ce("شغّال"),setTimeout(()=>j.forEach(t=>H({op:"plot",spec:t})),1500)}let Pe=0;function Ce(){E&&(H({op:"stop"}),clearTimeout(Pe),Pe=setTimeout(()=>{E&&le&&(new Uint8Array(le,0,1)[0]=2)},1500))}function os(){ye.length=0,clearTimeout(Pe),$&&Atomics.store(new Int32Array($,0,2),0,0)}l("runBtn").onclick=ts;l("stopBtn").onclick=Ce;let se=!1;l("pauseBtn").onclick=()=>{se=!se,H({op:se?"pause":"resume"}),l("pauseBtn").textContent=se?"▶":"⏸"};l("stepBtn").onclick=()=>{se=!0,l("pauseBtn").textContent="▶",H({op:"step",dt:.1})};l("rtf").onchange=()=>H({op:"rtf",v:+l("rtf").value});function Ge(e,s){const t=l("out"),o=document.createElement("span");(s||/\[(WARN|ERROR)\]/.test(e))&&(o.className="err"),o.textContent=e,t.appendChild(o),t.childNodes.length>800&&t.removeChild(t.firstChild),t.scrollTop=1e9}function J(e,s){const t=l("termOut"),o=document.createElement("span");for(s&&(o.className=s),o.textContent=e,t.appendChild(o);t.childNodes.length>1500;)t.removeChild(t.firstChild);l("termBox").scrollTop=1e9}const ae=[];let K=0;J(`# تيرمنال ros2: جرّب ros2 topic list، ros2 topic echo /odom، ros2 topic hz /scan، ros2 node info /robo_sim، ros2 interface show sensor_msgs/msg/LaserScan
# Ctrl+C يوقّف echo و hz و pub
`);l("termForm").onsubmit=e=>{e.preventDefault();const s=l("termIn").value.trim();if(s){if(ae.push(s),K=ae.length,l("termIn").value="",J("$ "+s+`
`,"cmd"),s==="clear"){l("termOut").textContent="";return}if(!E){J(`(شغّل المحاكاة الأول ▶: الأوامر بتكلّم الـ ROS graph وهو شغال)
`,"err");return}if(!_e){J(`(التيرمنال محتاج SharedArrayBuffer: حدّث الصفحة)
`,"err");return}H({op:"cli",line:s})}};l("termIn").onkeydown=e=>{if(e.key==="ArrowUp"&&K>0)K--,l("termIn").value=ae[K],e.preventDefault();else if(e.key==="ArrowDown")K=Math.min(ae.length,K+1),l("termIn").value=ae[K]||"",e.preventDefault();else if(e.key==="c"&&e.ctrlKey)H({op:"cli",line:"^C"}),e.preventDefault();else if(e.key==="Tab"){e.preventDefault();const s=l("termIn").value,t=s.split(" ").pop(),o=Object.keys(N&&N.topics||{}).concat((N&&N.nodes||[]).map(r=>"/"+r)).filter(r=>r.startsWith(t));o.length===1?l("termIn").value=s.slice(0,s.length-t.length)+o[0]+" ":o.length&&J(o.join("  ")+`
`)}};document.querySelectorAll(".btabs [role=tab]").forEach(e=>e.onclick=()=>{document.querySelectorAll(".btabs [role=tab]").forEach(s=>s.setAttribute("aria-selected",s===e)),l("termBox").hidden=e.dataset.b!=="term",l("out").hidden=e.dataset.b!=="out"});l("clrBtn").onclick=()=>{l("termOut").textContent="",l("out").textContent=""};function Ls(e){if(e.kind!=="world"){w=e,N=e.graph||N,e.truth_path&&(Q=e.truth_path),e.odom_path&&(we=e.odom_path),ze=e.markers||[],qe=e.paths||[];for(const s of e.maps||[])Fe[s.topic]=s;for(const[s,t]of Object.entries(e.plots||{}))re[s]=t;l("clock").textContent="t = "+e.t.toFixed(2)+" s"+(e.paused?" ⏸":"")+(e.rtf!==1?" ×"+e.rtf:""),l("hud").textContent=`v ${e.v.toFixed(2)} m/s   ω ${e.w.toFixed(2)} rad/s
truth (${e.truth[0].toFixed(2)}, ${e.truth[1].toFixed(2)}, ${(e.truth[2]*180/Math.PI).toFixed(0)}°)
odom  (${e.odom[0].toFixed(2)}, ${e.odom[1].toFixed(2)}, ${(e.odom[2]*180/Math.PI).toFixed(0)}°)`+(e.bump?`
💥 bumper`:""),S==="graph"&&Ie(),Cs()}}setInterval(()=>{je(),S==="plot"&&Bs()},40);let S="world",z=!1,B=!1;const W=l("cvWorld"),fe=l("cvRviz");let y=60,Be=20,We=20;function De(e){const s=e.getBoundingClientRect(),t=devicePixelRatio||1;return(e.width!==Math.round(s.width*t)||e.height!==Math.round(s.height*t))&&(e.width=Math.round(s.width*t),e.height=Math.round(s.height*t)),t}const Os=()=>innerWidth<=760?112:0;function Z(){const e=l("vbody").getBoundingClientRect(),s=Os(),[t,o]=m.size;y=Math.max(14,Math.min((e.width-24)/t,(e.height-24-s)/o)),Be=(e.width-t*y)/2,We=s+(e.height-s-o*y)/2}addEventListener("resize",()=>{if(Z(),q){const e=l("three").getBoundingClientRect();q.setSize(e.width,e.height),C.aspect=e.width/e.height,C.updateProjectionMatrix()}});const h=e=>Be+e*y,u=e=>l("vbody").getBoundingClientRect().height-We-e*y;function be(e,s,t,o,r,n,f){if(e.save(),e.translate(h(s),u(t)),e.rotate(-o),e.globalAlpha=f?.45:1,ie[l("robotSel").value].mec){const a=n*.72*y;e.fillStyle=r,e.fillRect(-a,-a*.85,2*a,1.7*a),e.fillStyle="#0B1020";for(const[d,p]of[[1,1],[1,-1],[-1,1],[-1,-1]])e.fillRect(d*a*.62-a*.3,p*a*.98-a*.14,a*.6,a*.28);e.strokeStyle="#FFD43B",e.lineWidth=1.2;for(const[d,p]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const v=d*a*.62,P=p*a*.98,c=d*p;e.beginPath(),e.moveTo(v-a*.2,P-c*a*.1),e.lineTo(v+a*.2,P+c*a*.1),e.stroke()}}else e.fillStyle=r,e.beginPath(),e.arc(0,0,n*y,0,7),e.fill(),e.fillStyle="#0B1020",e.fillRect(-n*.6*y,-n*1.05*y,n*1.2*y,n*.28*y),e.fillRect(-n*.6*y,n*.77*y,n*1.2*y,n*.28*y);e.strokeStyle="#fff",e.lineWidth=2,e.beginPath(),e.moveTo(0,0),e.lineTo(n*y,0),e.stroke(),e.restore()}function Rs(e,s,t){const[o,r]=s.size;e.fillStyle="#EEF1F8",e.fillRect(h(0),u(r),o*y,r*y),e.strokeStyle="#D8DEEE",e.lineWidth=1,e.beginPath();for(let n=0;n<=o*2;n++)e.moveTo(h(n/2),u(0)),e.lineTo(h(n/2),u(r));for(let n=0;n<=r*2;n++)e.moveTo(h(0),u(n/2)),e.lineTo(h(o),u(n/2));e.stroke(),e.lineCap="round";for(const n of s.lines||[])e.strokeStyle="#111",e.lineWidth=Math.max(2,.036*y),e.beginPath(),n.forEach(([f,a],d)=>d?e.lineTo(h(f),u(a)):e.moveTo(h(f),u(a))),e.stroke();e.strokeStyle="#3A4466",e.lineWidth=Math.max(3,.05*y),e.beginPath();for(const[n,f,a,d]of s.walls)e.moveTo(h(n),u(f)),e.lineTo(h(a),u(d));e.stroke(),e.fillStyle="#8B95B8";for(const[n,f,a,d]of s.boxes||[])e.fillRect(h(n),u(f+d),a*y,d*y);e.fillStyle="#7884AA";for(const[n,f,a]of s.cylinders||[])e.beginPath(),e.arc(h(n),u(f),a*y,0,7),e.fill();s.goal&&(e.strokeStyle="#18B37E",e.lineWidth=3,e.beginPath(),e.arc(h(s.goal[0]),u(s.goal[1]),.15*y,0,7),e.stroke())}function de(e,s,t,o,r){!s||s.length<2||(e.strokeStyle=t,e.lineWidth=o,e.setLineDash(r||[]),e.beginPath(),s.forEach(([n,f],a)=>a?e.lineTo(h(n),u(f)):e.moveTo(h(n),u(f))),e.stroke(),e.setLineDash([]))}function je(){S==="world"&&!z?Es():S==="world"&&z?Fs():S==="rviz"&&Ms()}function Es(){const e=De(W),s=W.getContext("2d");s.setTransform(e,0,0,e,0,0),s.clearRect(0,0,W.width,W.height),Z(),Rs(s,m);const t=ie[l("robotSel").value];if(w){const[o,r,n]=w.truth;if(w.scan){s.strokeStyle="rgba(255,60,60,.18)",s.lineWidth=1,s.beginPath();const f=o+t.lidar.x*Math.cos(n),a=r+t.lidar.x*Math.sin(n);w.scan.r.forEach((d,p)=>{if(d<0||p%3)return;const v=n+w.scan.a0+p*w.scan.da;s.moveTo(h(f),u(a)),s.lineTo(h(f+d*Math.cos(v)),u(a+d*Math.sin(v)))}),s.stroke()}de(s,Q,"#18B37E",2);for(const[f,a,d,p]of w.balls||[])s.fillStyle=p,s.beginPath(),s.arc(h(f),u(a),d*y,0,7),s.fill();be(s,o,r,n,"#5B3DF5",t.radius)}else{for(const[f,a,d,p]of m.balls||[])s.fillStyle=p,s.beginPath(),s.arc(h(f),u(a),d*y,0,7),s.fill();const[o,r,n]=m.start;be(s,o,r,n,"#5B3DF5",t.radius)}B&&js(s)}const L={grid:!0,robot:!0,tf:!0,scan:!0,odomPath:!0,truth:!1,paths:!0,markers:!0,maps:!0,fixed:"odom"};function As(){const e=l("rvizOpts");e.innerHTML='<b>Global Options</b><label>Fixed Frame <select id="rvFixed"><option>odom</option><option value="world">world (ground truth)</option></select></label><b>Displays</b>'+[["grid","Grid"],["robot","RobotModel"],["tf","TF"],["scan","LaserScan /scan"],["odomPath","Odometry (trail)"],["truth","Ground truth (ghost)"],["paths","Path"],["markers","Marker"],["maps","Map"]].map(([s,t])=>`<label><input type="checkbox" data-k="${s}" ${L[s]?"checked":""}> ${t}</label>`).join(""),e.querySelectorAll("input").forEach(s=>s.onchange=()=>{L[s.dataset.k]=s.checked}),l("rvFixed").value=L.fixed,l("rvFixed").onchange=()=>{L.fixed=l("rvFixed").value}}As();function Ms(){const e=De(fe),s=fe.getContext("2d");s.setTransform(e,0,0,e,0,0),Z();const t=fe.width/e,o=fe.height/e;if(s.fillStyle="#303040",s.fillRect(0,0,t,o),L.grid){s.strokeStyle="#4A4A5C",s.lineWidth=1,s.beginPath();for(let p=-20;p<=40;p++)s.moveTo(h(p),0),s.lineTo(h(p),o),s.moveTo(0,u(p)),s.lineTo(t,u(p));s.stroke()}for(const p of Object.values(Fe))L.maps&&qs(s,p);if(!w){s.fillStyle="#AAB",s.font="14px system-ui",s.fillText("شغّل المحاكاة ▶ عشان RViz يستقبل /tf و /scan و /odom",20,30);return}const r=L.fixed==="world",[n,f,a]=r?w.truth:w.odom,d=ie[l("robotSel").value];if(L.truth&&!r&&be(s,w.truth[0],w.truth[1],w.truth[2],"#18B37E",d.radius,!0),L.odomPath&&de(s,r?Q:we,"#FF3B30",2),L.truth&&!r&&de(s,Q,"rgba(24,179,126,.6)",2,[6,5]),L.scan&&w.scan){s.fillStyle="#FF2020";const p=n+d.lidar.x*Math.cos(a),v=f+d.lidar.x*Math.sin(a);w.scan.r.forEach((P,c)=>{if(P<0)return;const i=a+w.scan.a0+c*w.scan.da;s.fillRect(h(p+P*Math.cos(i))-1.5,u(v+P*Math.sin(i))-1.5,3,3)})}if(L.paths)for(const p of qe)de(s,p.pts,"#49C2FF",2);if(L.markers)for(const p of ze)zs(s,p);L.robot&&be(s,n,f,a,"#C9CED8",d.radius),L.tf&&(Te(s,0,0,0,"odom",.5),Te(s,n,f,a,"base_footprint",.25,14),Te(s,n+d.lidar.x*Math.cos(a),f+d.lidar.x*Math.sin(a),a,"base_scan",.15,-4))}function Te(e,s,t,o,r,n,f=-4){e.lineWidth=2.5,e.strokeStyle="#FF4040",e.beginPath(),e.moveTo(h(s),u(t)),e.lineTo(h(s+n*Math.cos(o)),u(t+n*Math.sin(o))),e.stroke(),e.strokeStyle="#40E040",e.beginPath(),e.moveTo(h(s),u(t)),e.lineTo(h(s-n*Math.sin(o)),u(t+n*Math.cos(o))),e.stroke(),e.fillStyle="#E8E8F0",e.font="11px ui-monospace, monospace",e.fillText(r,h(s)+6,u(t)+f)}function zs(e,s){const t=`rgba(${s.color[0]*255|0},${s.color[1]*255|0},${s.color[2]*255|0},${s.color[3]||1})`;if(e.fillStyle=t,e.strokeStyle=t,s.type===8||s.type===7||s.type===6)for(const[o,r]of s.pts){const n=Math.max(2,(s.sx||.05)*y);e.fillRect(h(o)-n/2,u(r)-n/2,n,n)}else if(s.type===4||s.type===5)e.lineWidth=Math.max(1,(s.sx||.02)*y),e.beginPath(),s.pts.forEach(([o,r],n)=>n&&(s.type===4||n%2)?e.lineTo(h(o),u(r)):e.moveTo(h(o),u(r))),e.stroke();else if(s.type===2||s.type===3)e.beginPath(),e.arc(h(s.x),u(s.y),Math.max(3,(s.sx||.1)*y/2),0,7),e.fill();else if(s.type===1){const o=(s.sx||.1)*y,r=(s.sy||.1)*y;e.fillRect(h(s.x)-o/2,u(s.y)-r/2,o,r)}else s.type===9?(e.font="13px system-ui",e.fillText(s.text,h(s.x),u(s.y))):s.type===0&&(e.lineWidth=3,e.beginPath(),e.moveTo(h(s.x),u(s.y)),e.lineTo(h(s.x+(s.sx||.3)),u(s.y)),e.stroke())}function qs(e,s){if(!s._img){const t=document.createElement("canvas");t.width=s.w,t.height=s.h;const o=t.getContext("2d"),r=o.createImageData(s.w,s.h);for(let n=0;n<s.h;n++)for(let f=0;f<s.w;f++){const a=s.data[n*s.w+f],d=((s.h-1-n)*s.w+f)*4,p=a<0?128:255-a*2.55;r.data[d]=r.data[d+1]=r.data[d+2]=p,r.data[d+3]=200}o.putImageData(r,0,0),s._img=t}e.imageSmoothingEnabled=!1,e.drawImage(s._img,h(s.ox),u(s.oy+s.h*s.res),s.w*s.res*y,s.h*s.res*y)}let q=null,M=null,C=null,he=null,Y=null,Le=null,Oe=[];function He(){const e=l("three"),s=e.getBoundingClientRect();q||(q=new as({antialias:!0}),q.setPixelRatio(devicePixelRatio||1),e.appendChild(q.domElement),C=new is(50,1,.05,100),he=new fs(C,q.domElement)),q.setSize(s.width||600,s.height||400),C.aspect=(s.width||600)/(s.height||400),C.updateProjectionMatrix(),M=new ps,M.background=new ms("#BFD3F2"),M.add(new cs(16777215,4478310,1.1));const t=new ds(16777215,1);t.position.set(3,-4,8),M.add(t);const[o,r]=m.size,n=new F(new Xe(o,r),new I({color:"#E4E8F2"}));n.position.set(o/2,r/2,0),M.add(n);const f=new hs(Math.max(o,r),Math.max(o,r)*2,12107990,13489123);f.rotation.x=Math.PI/2,f.position.set(Math.max(o,r)/2,Math.max(o,r)/2,.001),M.add(f);const a=new I({color:"#7782A8"});for(const[c,i,g,x]of m.walls){const T=Math.hypot(g-c,x-i)||.01,A=new F(new ve(T,.05,.3),a);A.position.set((c+g)/2,(i+x)/2,.15),A.rotation.z=Math.atan2(x-i,g-c),M.add(A)}for(const[c,i,g,x]of m.boxes||[]){const T=new F(new ve(g,x,.45),new I({color:"#B98A55"}));T.position.set(c+g/2,i+x/2,.225),M.add(T)}for(const[c,i,g]of m.cylinders||[]){const x=new F(new ke(g,g,.5,24),new I({color:"#5D6B9E"}));x.rotation.x=Math.PI/2,x.position.set(c,i,.25),M.add(x)}for(const c of m.lines||[])for(let i=1;i<c.length;i++){const[g,x]=c[i-1],[T,A]=c[i],ee=Math.hypot(T-g,A-x),G=new F(new Xe(ee,.036),new us({color:"#111"}));G.position.set((g+T)/2,(x+A)/2,.002),G.rotation.z=Math.atan2(A-x,T-g),M.add(G)}Oe=(m.balls||[]).map(([c,i,g,x])=>{const T=new F(new _s(g,20,14),new I({color:x}));return T.position.set(c,i,g),M.add(T),T});const d=ie[l("robotSel").value];Y=new gs;const p=new F(new ke(d.radius,d.radius,.12,32),new I({color:"#2A2F3E"}));p.rotation.x=Math.PI/2,p.position.z=.08,Y.add(p);const v=new F(new ke(.035,.035,.03,20),new I({color:"#5B3DF5"}));v.rotation.x=Math.PI/2,v.position.set(d.lidar.x,0,.16),Y.add(v);const P=new F(new ve(.05,.02,.02),new I({color:"#FFD43B"}));P.position.set(d.radius-.02,0,.15),Y.add(P),M.add(Y),Le=new ys(new bs,new ws({color:16719904,size:.035})),M.add(Le),C.up.set(0,0,1),C.position.set(o/2,-r*.55,Math.max(o,r)*.95),he.target.set(o/2,r/2,0),he.update()}function Fs(){q||He();const[e,s,t]=w?w.truth:m.start;if(Y.position.set(e,s,0),Y.rotation.z=t,w&&w.scan){const o=ie[l("robotSel").value],r=e+o.lidar.x*Math.cos(t),n=s+o.lidar.x*Math.sin(t),f=[];w.scan.r.forEach((a,d)=>{if(a<0)return;const p=t+w.scan.a0+d*w.scan.da;f.push(r+a*Math.cos(p),n+a*Math.sin(p),.17)}),Le.geometry.setAttribute("position",new xs(f,3))}w&&(w.balls||[]).forEach((o,r)=>Oe[r]&&Oe[r].position.set(o[0],o[1],o[2])),he.update(),q.render(M,C)}l("dimBtn").onclick=()=>{z=!z,l("dimBtn").textContent=z?"2D":"3D",l("three").hidden=!z||S!=="world",l("cvWorld").hidden=z||S!=="world",z&&(B=!1,l("editBtn").classList.remove("on"),l("edTools").hidden=!0,He())};let Se=!0;function Ie(){if(!N){l("graphBox").innerHTML='<p style="padding:20px;color:#8E9AC2">شغّل المحاكاة ▶ عشان تشوف الـ nodes والـ topics</p>';return}const e=/^\/(tf|tf_static|clock|robot_description|joint_states|parameter_events|rosout)$/,s=Object.entries(N.topics).filter(([c])=>!Se||!e.test(c)),t=N.nodes,o=t.filter(c=>s.some(([,i])=>i.pub.includes(c))&&!s.some(([,i])=>i.sub.includes(c))),r=t.filter(c=>o.includes(c)||c==="robo_sim"),n=t.filter(c=>!r.includes(c)),f=46,a=Math.max(r.length,n.length,s.length)*f+60,d=Math.max(760,l("graphBox").clientWidth-4),p={};r.forEach((c,i)=>p["n:"+c]=[110,50+i*f*Math.max(1,s.length/Math.max(1,r.length))]),n.forEach((c,i)=>p["n:"+c]=[d-110,50+i*f*Math.max(1,s.length/Math.max(1,n.length))]),s.forEach(([c],i)=>p["t:"+c]=[d/2,40+i*f]);let v=`<svg width="${d}" height="${a}" font-family="ui-monospace, monospace" font-size="12"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#8E9AC2"/></marker></defs>`;const P=(c,i,g)=>{const[x,T]=p[c],[A,ee]=p[i],G=x+(A>x?85:-85),xe=A+(A>x?-95:95);v+=`<path d="M${G},${T} C${(G+xe)/2},${T} ${(G+xe)/2},${ee} ${xe},${ee}" fill="none" stroke="${g}" stroke-width="1.4" marker-end="url(#ah)"/>`};for(const[c,i]of s){for(const g of i.pub)p["n:"+g]&&P("n:"+g,"t:"+c,"#5B7BD5");for(const g of i.sub)p["n:"+g]&&P("t:"+c,"n:"+g,"#18B37E")}for(const c of t){const[i,g]=p["n:"+c];v+=`<ellipse cx="${i}" cy="${g}" rx="88" ry="17" fill="#1D2542" stroke="#7B5CFF"/><text x="${i}" y="${g+4}" text-anchor="middle" fill="#E6EBFF">/${c}</text>`}for(const[c,i]of s){const[g,x]=p["t:"+c];v+=`<rect x="${g-95}" y="${x-15}" width="190" height="30" rx="4" fill="#10162B" stroke="#3A4A7A"/><text x="${g}" y="${x+4}" text-anchor="middle" fill="#B8C4FF">${c}</text><title>${i.type}</title>`}v+="</svg>",l("graphBox").innerHTML=`<div style="padding:6px 10px;color:#8E9AC2;font:12px system-ui;direction:rtl"><label><input type="checkbox" id="gDbg" ${Se?"checked":""}> اخفي الـ topics بتاعة النظام (tf و clock…)</label> · الأزرق: publish، والأخضر: subscribe</div>`+v,l("gDbg").onchange=()=>{Se=l("gDbg").checked,Ie()}}const j=["/odom.twist.twist.linear.x","/cmd_vel.linear.x"];{const e=new URLSearchParams(location.search).get("ex");e&&_[e]&&_[e].plots&&(j.length=0,j.push(..._[e].plots))}{let e=null;try{e=localStorage.getItem("robosim-files")}catch{}!e&&!new URLSearchParams(location.search).get("ex")&&setTimeout(()=>{Ue(),l("exDlg").showModal()},300)}const pe=["#FF5A5A","#49C2FF","#18B37E","#FFD43B","#B48CFF","#FF8A1F"];function Cs(){if(!N)return;const e=l("plotList");if(e.dataset.n===String(Object.keys(N.topics).length))return;e.dataset.n=Object.keys(N.topics).length;const s={"nav_msgs/msg/Odometry":["/pose/pose/position/x","/pose/pose/position/y","/twist/twist/linear/x","/twist/twist/angular/z"],"geometry_msgs/msg/Twist":["/linear/x","/angular/z"],"sensor_msgs/msg/Imu":["/angular_velocity/z","/linear_acceleration/x"],"sensor_msgs/msg/Range":["/range"]};e.innerHTML=Object.entries(N.topics).flatMap(([t,o])=>(s[o.type]||[]).map(r=>`<option value="${t}${r}">`)).join("")}l("plotForm").onsubmit=e=>{e.preventDefault();const s=l("plotIn").value.trim();if(!s)return;const o=Object.keys(N&&N.topics||{}).filter(n=>s.startsWith(n+"/")).sort((n,f)=>f.length-n.length)[0];if(!o){D("اكتب topic موجود، زي /odom/twist/twist/linear/x");return}const r=o+"."+s.slice(o.length+1).split("/").join(".");j.includes(r)||j.push(r),re[r]=re[r]||[],H({op:"plot",spec:r}),l("plotIn").value=""};function Bs(){const e=l("cvPlot"),s=De(e),t=e.getContext("2d");t.setTransform(s,0,0,s,0,0);const o=e.width/s,r=e.height/s;t.fillStyle="#10162B",t.fillRect(0,0,o,r);const n=j.map(i=>[i,re[i]||[]]).filter(([,i])=>i.length);if(t.fillStyle="#8E9AC2",t.font="12px ui-monospace, monospace",!n.length){t.fillText(E?"بيجمّع…":"شغّل المحاكاة ▶",20,30);return}const f=n.flatMap(([,i])=>i),a=Math.max(...f.map(i=>i[0])),d=a-20;let p=Math.min(...f.map(i=>i[1])),v=Math.max(...f.map(i=>i[1]));v-p<1e-6&&(v+=.5,p-=.5);const P=i=>50+(i-d)/20*(o-70),c=i=>r-30-(i-p)/(v-p)*(r-50);t.strokeStyle="#26304F",t.beginPath();for(let i=0;i<=4;i++){const g=p+(v-p)*i/4;t.moveTo(50,c(g)),t.lineTo(o-20,c(g)),t.fillText(g.toFixed(2),4,c(g)+4)}t.stroke(),n.forEach(([i,g],x)=>{t.strokeStyle=pe[x%pe.length],t.lineWidth=2,t.beginPath(),g.filter(T=>T[0]>=d).forEach(([T,A],ee)=>ee?t.lineTo(P(T),c(A)):t.moveTo(P(T),c(A))),t.stroke(),t.fillStyle=pe[x%pe.length],t.fillText(i.replace(".","/").split(".").join("/"),60,20+x*16)}),t.fillStyle="#8E9AC2",t.fillText("t (s) · آخر 20 ثانية",o-160,r-8)}document.querySelectorAll(".vtabs [role=tab]").forEach(e=>e.onclick=()=>{S=e.dataset.v,document.querySelectorAll(".vtabs [role=tab]").forEach(s=>s.setAttribute("aria-selected",s===e)),l("cvWorld").hidden=!(S==="world"&&!z),l("three").hidden=!(S==="world"&&z),l("cvRviz").hidden=S!=="rviz",l("graphBox").hidden=S!=="graph",l("plotBox").hidden=S!=="plot",l("rvizOpts").hidden=S!=="rviz",l("optWorld").hidden=S!=="world",l("edTools").hidden=!(S==="world"&&B),l("hud").hidden=S==="graph"||S==="plot",S==="graph"&&Ie()});const ls={w:[.2,0],x:[-.2,0],a:[0,1.2],d:[0,-1.2],s:[0,0]};let Ke=null;function Re(e){if(!E){D("شغّل المحاكاة الأول ▶");return}const[s,t]=ls[e];H({op:"key",v:s,w:t})}document.querySelectorAll(".teleop button").forEach(e=>{e.onpointerdown=()=>{Re(e.dataset.k),Ke=setInterval(()=>Re(e.dataset.k),100)},e.onpointerup=e.onpointerleave=()=>{clearInterval(Ke)}});l("vbody").addEventListener("keydown",e=>{const s={ArrowUp:"w",ArrowDown:"x",ArrowLeft:"a",ArrowRight:"d"," ":"s"}[e.key]||e.key.toLowerCase();ls[s]&&(Re(s),e.preventDefault())});let O="wall",k=null,te=null;const Ws=[["wall","🧱 حيطة"],["box","📦 صندوق"],["cyl","⚪ عمود"],["ball","🟠 كورة"],["line","➖ خط أسود"],["start","🤖 البداية"],["goal","🎯 هدف"],["erase","🧽 امسح"]];function ue(){l("edTools").innerHTML=`<div class="row">${Ws.map(([e,s])=>`<button class="sb${O===e?" on":""}" data-t="${e}">${s}</button>`).join("")}</div>
  <div class="row">العرض <input id="edW" type="number" step="0.5" min="2" max="30" value="${m.size[0]}"> الطول <input id="edH" type="number" step="0.5" min="2" max="30" value="${m.size[1]}"> م</div>
  <div class="row"><button class="sb" id="edSave">💾 احفظ</button><button class="sb" id="edExport">⬇ JSON</button><label class="sb">⬆ JSON<input type="file" id="edImport" accept=".json" hidden></label><button class="sb" id="edClear">🗑 فاضي</button></div>
  <small>اسحب عشان ترسم حيطة أو صندوق، ودوس للعمود والكورة. الخط الأسود: دوس نقطة نقطة، ودبل كليك يخلّصه. كل حاجة على شبكة 5 سم.</small>`,l("edTools").querySelectorAll("[data-t]").forEach(e=>e.onclick=()=>{O=e.dataset.t,te=null,ue()}),l("edW").onchange=l("edH").onchange=()=>{const e=+l("edW").value,s=+l("edH").value;m.walls=m.walls.filter(t=>!rs(t)),m.size=[e,s],m.walls.unshift(...X(e,s)),Z()},l("edSave").onclick=()=>{const e=prompt("اسم العالم",m.name.startsWith("⭐")?m.name:"عالمي");if(e){m.name=e,ge[e]=structuredClone(m);try{localStorage.setItem("robosim-worlds",JSON.stringify(ge))}catch{}U="my:"+e,Qe(),D("💾 اتحفظ")}},l("edExport").onclick=()=>{const e=document.createElement("a");e.href=URL.createObjectURL(new Blob([JSON.stringify(m,null,1)],{type:"application/json"})),e.download=(m.name||"world")+".robosim.json",e.click()},l("edImport").onchange=async e=>{try{const s=JSON.parse(await e.target.files[0].text());if(!s.size||!s.walls)throw 0;m=s,Z(),ue(),D("⬆ اتحمّل")}catch{D("الملف ده مش عالم روبو سيم")}},l("edClear").onclick=()=>{m={name:"عالم جديد",size:m.size,walls:X(...m.size),boxes:[],cylinders:[],balls:[],lines:[],start:[.5,.5,0]},ue()}}const rs=([e,s,t,o])=>{const[r,n]=m.size;return s===0&&o===0||s===n&&o===n||e===0&&t===0||e===r&&t===r};l("editBtn").onclick=()=>{if(E){D("وقّف المحاكاة الأول عشان تعدّل العالم");return}B=!B,l("editBtn").classList.toggle("on",B),l("edTools").hidden=!B,B&&(w=null,Q=[],U.startsWith("my:")||(m.name=m.name+" (نسخة)"),ue())};const Ye=e=>Math.round(e*20)/20;function ns(e){const s=W.getBoundingClientRect();return[Ye((e.clientX-s.left-Be)/y),Ye((s.height-We-(e.clientY-s.top))/y)]}W.addEventListener("pointerdown",e=>{if(!B)return;const[s,t]=ns(e);O==="wall"||O==="box"||O==="start"?k=[s,t,s,t]:O==="cyl"?m.cylinders.push([s,t,.15]):O==="ball"?m.balls.push([s,t,.05,"#FF8A1F"]):O==="goal"?m.goal=[s,t]:O==="line"?te?te.push([s,t]):(te=[[s,t]],m.lines.push(te)):O==="erase"&&Ds(s,t)});W.addEventListener("dblclick",()=>{te=null});W.addEventListener("pointermove",e=>{if(k){const[s,t]=ns(e);k[2]=s,k[3]=t}});W.addEventListener("pointerup",()=>{if(!k)return;const[e,s,t,o]=k;k=null,O==="wall"&&Math.hypot(t-e,o-s)>.04?m.walls.push([e,s,t,o]):O==="box"&&Math.abs(t-e)>.04&&Math.abs(o-s)>.04?m.boxes.push([Math.min(e,t),Math.min(s,o),Math.abs(t-e),Math.abs(o-s)]):O==="start"&&(m.start=[e,s,Math.hypot(t-e,o-s)>.04?Math.atan2(o-s,t-e):m.start[2]])});function Ds(e,s){const t=(o,r,n,f)=>{const a=n-o,d=f-r,p=a*a+d*d||1e-9,v=Math.max(0,Math.min(1,((e-o)*a+(s-r)*d)/p));return Math.hypot(e-o-v*a,s-r-v*d)<.1};m.walls=m.walls.filter(o=>rs(o)||!t(...o)),m.boxes=m.boxes.filter(([o,r,n,f])=>!(e>o&&e<o+n&&s>r&&s<r+f)),m.cylinders=m.cylinders.filter(([o,r,n])=>Math.hypot(e-o,s-r)>n+.05),m.balls=m.balls.filter(([o,r])=>Math.hypot(e-o,s-r)>.12),m.lines=m.lines.filter(o=>!o.some(([r,n],f)=>f&&t(o[f-1][0],o[f-1][1],r,n)))}function js(e){k&&O==="wall"&&(e.strokeStyle="#7B5CFF",e.lineWidth=4,e.beginPath(),e.moveTo(h(k[0]),u(k[1])),e.lineTo(h(k[2]),u(k[3])),e.stroke()),k&&O==="box"&&(e.fillStyle="rgba(123,92,255,.4)",e.fillRect(h(Math.min(k[0],k[2])),u(Math.max(k[1],k[3])),Math.abs(k[2]-k[0])*y,Math.abs(k[3]-k[1])*y))}Z();je();
