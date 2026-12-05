import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */import{W as at,v as it,y as ct,t as ft,u as dt,H as pt,w as mt,b as L,P as Ge,a4 as j,G as ht,B as ve,C as ke,M as ut,S as _t,J as gt,a5 as yt,a as wt,a6 as bt,F as xt}from"./OrbitControls-bvEIIdDm.js";import{m as vt}from"./py-editor-xJd9gkNH.js";import"./index-3AuamFDQ.js";import"./index-B5iul0fB.js";const S={avoid:{name:"تجنّب العوائق (LaserScan)",world:"warehouse",files:{"avoider.py":`import rclpy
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
`}}};S.team.files["avoider.py"]=S.avoid.files["avoider.py"];S.pid={name:"PID: اقف على بعد 50 سم من الحيطة",world:"empty",plots:["/distance_error.data","/cmd_vel.linear.x"],files:{"pid_stop.py":`import rclpy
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
`}};S.safety={name:"فرامل طوارئ: node أمان بين السواق والعجل",world:"warehouse",files:{"reckless_driver.py":`import random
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
`}};S.patrol={name:"دورية على نقط في المخزن",world:"warehouse",files:{"patrol.py":`import math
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
`}};S.action={name:"Action: «روح لنقطة» بـ feedback وإلغاء",world:"empty",files:{"goto_server.py":`import math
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
`}};S.mecanum={name:"Mecanum: امشي جنب ومايل ولف حوالين نقطة",world:"empty",robot:"mecanum",plots:["/odom.twist.twist.linear.x","/odom.twist.twist.linear.y"],files:{"mecanum_moves.py":`import math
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
`}};const kt={teleop:{icon:"🎮",level:1,desc:"سوق بالأسهم، واكتب أوامر ros2 في التيرمنال، وnode بتحذّرك قبل ما تخبط.",look:"rqt_graph و ros2 topic echo /odom"},avoid:{icon:"🚧",level:1,desc:"الروبوت بيمشي، ولو فيه حاجة قدامه في الليزر بيلف.",look:"RViz: نقط الـ LaserScan"},line:{icon:"➖",level:1,desc:"3 حساسات تحت الروبوت بتشوف الخط الأسود، والروبوت بيمشي عليه.",look:"ros2 topic echo /line_sensors"},pid:{icon:"🎯",level:2,desc:"P و I و D على المسافة من الحيطة. غيّر المعاملات من التيرمنال وشوف الفرق في الرسم.",look:"rqt_plot: /distance_error"},wall:{icon:"🧱",level:2,desc:"يمشي والحيطة على يمينه على بعد ثابت، بشعاعين ليزر للمسافة والزاوية.",look:"ros2 param set /wall_follower ka 0.0"},goal:{icon:"📍",level:2,desc:"يروح لأربع نقط بالـ odometry. هل وصل فعلًا؟",look:"RViz مع Ground truth"},safety:{icon:"🛑",level:2,desc:"سوّاق متهوّر، و node أمان في النص بتفرمل قبل الخبطة. ملفين = برنامجين.",look:"rqt_graph: /cmd_vel_raw ← → /cmd_vel"},patrol:{icon:"🔁",level:2,desc:"دورية على ممرات المخزن ووقفة عند كل نقطة، لفة ورا لفة.",look:"RViz: الـ odometry بتبعد عن الحقيقة"},team:{icon:"🗺",level:3,desc:"اتنين nodes مع بعض: واحدة بتسوق، والتانية بترسم المسار والعوائق القريبة في RViz.",look:"RViz: Path و Marker"},mecanum:{icon:"🛞",level:2,desc:"روبوت بـ 4 عجل mecanum: يمشي جنب ومايل من غير ما يلف، ويلف حوالين نقطة وهو باصص لها. وبيطبع سرعة كل عجلة.",look:"rqt_plot: linear.x و linear.y"},action:{icon:"📦",level:3,desc:"Action server بواجهة Nav2 و client بيبعت 3 أهداف، ويلغي واحد في النص.",look:"ros2 action list والـ output"}},n=e=>document.getElementById(e),W=e=>{const t=n("toast");t.textContent=e,t.hidden=!1,clearTimeout(W.t),W.t=setTimeout(()=>{t.hidden=!0},2600)};if(!self.crossOriginIsolated&&"serviceWorker"in navigator&&location.protocol!=="file:"){let e=!1;try{e=sessionStorage.getItem("coi-tried-sim")==="1"}catch{}if(!e){try{sessionStorage.setItem("coi-tried-sim","1")}catch{}navigator.serviceWorker.register("/coi-sw.js",{scope:"/"}).then(t=>{t.active&&!navigator.serviceWorker.controller?location.reload():navigator.serviceWorker.ready.then(()=>location.reload())}).catch(()=>{})}}const _e=!!self.crossOriginIsolated;document.documentElement.classList.add("labDark");const Ye=()=>{if(innerWidth<=900){n("sim").style.height="";return}n("sim").style.height=Math.max(620,innerHeight-n("sim").getBoundingClientRect().top-scrollY)+"px"};Ye();addEventListener("resize",Ye);let Xe="/vendor/pyodide/";{const e=new URLSearchParams(location.search).get("pyo");e&&/^\/[^/]/.test(e)&&(Xe=location.origin+e.replace(/\/?$/,"/"))}const Tt=(e,t,o,s)=>[[e,t,e+o,t],[e+o,t,e+o,t+s],[e+o,t+s,e,t+s],[e,t+s,e,t]],G=(e,t)=>Tt(0,0,e,t),Ee={empty:{name:"غرفة فاضية",size:[6,6],walls:G(6,6),boxes:[],cylinders:[],balls:[],lines:[],start:[1,1,0]},corridor:{name:"ممر فيه لفّات",size:[8,5],walls:[...G(8,5),[0,1.2,6.2,1.2],[1.8,2.5,8,2.5],[0,3.8,6.2,3.8]],boxes:[],cylinders:[],balls:[],lines:[],start:[.6,.6,0]},maze:{name:"متاهة",size:[6,6],walls:[...G(6,6),[1.5,0,1.5,4.5],[3,1.5,3,6],[4.5,0,4.5,4.5],[1.5,4.5,2.4,4.5],[3.6,1.5,4.5,1.5]],boxes:[],cylinders:[],balls:[],lines:[],start:[.7,.7,Math.PI/2],goal:[5.3,5.3]},warehouse:{name:"مخزن",size:[10,8],walls:G(10,8),boxes:[[1.5,1.5,2.5,.6],[1.5,3.7,2.5,.6],[1.5,5.9,2.5,.6],[5.5,1.5,3,.6],[5.5,3.7,3,.6],[5.5,5.9,3,.6]],cylinders:[[4.8,4,.15],[9,.8,.2],[.6,7.2,.2]],balls:[],lines:[],start:[.6,.6,0]},arena:{name:"ملعب كورة",size:[5,4],walls:G(5,4),boxes:[],cylinders:[[1.2,2.8,.12],[3.8,1.1,.12]],balls:[[3.2,2.4,.05,"#FF8A1F"]],lines:[],start:[.8,.8,0]},line:{name:"تراك خط أسود",size:[6,4],walls:G(6,4),boxes:[],cylinders:[],balls:[],lines:[[[1,1],[5,1],[5.6,1.6],[5.6,2.4],[5,3],[1,3],[.4,2.4],[.4,1.6],[1,1]]],start:[1.6,1,0]}},ie={burger:{radius:.105,lidar:{x:-.032,range_max:3.5},sonar:{x:.09}},fast:{radius:.12,lidar:{x:0,range_max:8},sonar:{x:.11}},mecanum:{radius:.14,mec:!0,lidar:{x:0,range_max:6},sonar:{x:.13}}};let ge={};try{ge=JSON.parse(localStorage.getItem("robosim-worlds")||"{}")}catch{}const Re=()=>({...Ee,...Object.fromEntries(Object.entries(ge).map(([e,t])=>["my:"+e,t]))});let K="warehouse",d=structuredClone(Ee[K]),y={},B=null;try{const e=JSON.parse(localStorage.getItem("robosim-files")||"null");e&&Object.keys(e).length&&(y=e)}catch{}Object.keys(y).length||(y={...S.avoid.files});B=Object.keys(y)[0];const Me=vt(n("editor"),{doc:y[B],onRun:()=>ot(),onChange:e=>{y[B]=e,se()}}),se=()=>{try{localStorage.setItem("robosim-files",JSON.stringify(y))}catch{}};function re(e){Me.view.dispatch({changes:{from:0,to:Me.view.state.doc.length,insert:e}})}function Y(){const e=n("ftabs");e.innerHTML="";for(const o of Object.keys(y)){const s=document.createElement("button");s.className=o===B?"on":"",s.innerHTML="🐍 "+o+(Object.keys(y).length>1?'<span class="x" title="امسح الملف">✕</span>':""),s.onclick=l=>{if(l.target.classList.contains("x")){confirm("أمسح "+o+"؟")&&(delete y[o],B===o&&(B=Object.keys(y)[0]),re(y[B]),se(),Y());return}B=o,re(y[o]),Y()},s.ondblclick=()=>{const l=prompt("اسم الملف",o);if(!l||l===o||y[l])return;const r=/\.py$/.test(l)?l:l+".py";y[r]=y[o],delete y[o],B=r,se(),Y()},e.appendChild(s)}const t=document.createElement("button");t.textContent="＋ node",t.title="ملف جديد = برنامج ROS 2 جديد",t.onclick=()=>{let o=1;for(;y["node"+o+".py"];)o++;const s="node"+o+".py";y[s]=`import rclpy
from rclpy.node import Node


class MyNode(Node):
    def __init__(self):
        super().__init__('node${o}')
        self.create_timer(1.0, self.tick)

    def tick(self):
        self.get_logger().info('hello from node${o}')


rclpy.init()
rclpy.spin(MyNode())
`,B=s,re(y[s]),se(),Y()},e.appendChild(t)}Y();function St(e){const t=S[e];t&&(E&&ze(),y={...t.files},B=Object.keys(y)[0],re(y[B]),se(),Y(),Ze(t.world),t.plots&&(q.length=0,q.push(...t.plots)),W("✨ "+t.name+": دوس ▶ شغّل"))}const Mt={1:"🟢 مبتدئ",2:"🟡 متوسط",3:"🔴 متقدم"};function Ke(){let e="";for(const t of[1,2,3]){e+=`<div class="exLvl">${Mt[t]}</div>`;for(const[o,s]of Object.entries(kt).filter(([,l])=>l.level===t)){const l=S[o],r=Re()[l.world];e+=`<button class="exCard" data-k="${o}"><span class="t"><span class="ic">${s.icon}</span>${l.name}</span><span class="d">${s.desc}</span>
        <span class="m"><span>🌍 ${r?r.name:l.world}</span><span dir="ltr">${Object.keys(l.files).length} × .py</span></span><span class="lk">👀 ${s.look}</span></button>`}}n("exGrid").innerHTML=e,n("exGrid").querySelectorAll(".exCard").forEach(t=>t.onclick=()=>{n("exDlg").close(),St(t.dataset.k)})}n("exBtn").onclick=()=>{Ke(),n("exDlg").showModal()};n("exClose").onclick=()=>n("exDlg").close();n("exDlg").addEventListener("click",e=>{e.target===n("exDlg")&&n("exDlg").close()});function Qe(){const e=n("worldSel");e.innerHTML="";for(const[t,o]of Object.entries(Re()))e.insertAdjacentHTML("beforeend",`<option value="${t}">${t.startsWith("my:")?"⭐ ":""}${o.name}</option>`);e.value=K}function Ze(e){const t=Re()[e];t&&(K=e,d=structuredClone(t),n("worldSel").value=e,Q=[],be=[],w=null,Z(),N&&Ie(),qe())}{const e=new URLSearchParams(location.search).get("ex");e&&S[e]&&(y={...S[e].files},B=Object.keys(y)[0],re(y[B]),Y(),K=S[e].world,d=structuredClone(Ee[K]),S[e].robot&&(n("robotSel").value=S[e].robot))}Qe();n("worldSel").onchange=()=>{E&&ze(),Ze(n("worldSel").value)};let de=null,Ce=!1,E=!1,ne=null,He=null,H=null,w=null,Q=[],be=[],M=null,le={},Ne=[],Oe=[],Le={};const ye=[];function I(e){E&&(ye.push(JSON.stringify(e)),et())}function et(){if(!H||!ye.length)return;const e=new Int32Array(H,0,2);if(Atomics.load(e,0)!==0)return;const t=new TextEncoder().encode(ye.shift());new Uint8Array(H,8,t.length).set(t),Atomics.store(e,1,t.length),Atomics.store(e,0,1),Atomics.notify(new Int32Array(H,0,1),0)}setInterval(et,15);function Pt(){_e&&(ne=new SharedArrayBuffer(12),He=new SharedArrayBuffer(16384),H=new SharedArrayBuffer(65536)),de=new Worker(new URL("/assets/py-worker-DP4ZEtmt.js",import.meta.url),{type:"module"}),de.onmessage=e=>{const t=e.data;if(t.type==="ready"){Ce=!0,n("runBtn").disabled=!1,pe(_e?"جاهز":"جاهز (من غير SharedArrayBuffer: التيرمنال والإيقاف المؤقت مش هيشتغلوا)");return}if(t.type==="fail"){pe("مقدرناش نحمّل بايثون");return}if(t.type==="out"){Ve(t.s,t.err);return}if(t.type==="simterm"){X(t.s);return}if(t.type==="simframe"){At(JSON.parse(t.s));return}t.type==="done"&&(E=!1,st(),tt(),pe(t.error?"وقف بغلطة":"وقف"),t.error&&!/KeyboardInterrupt/.test(t.error.msg)&&Ve(`
`+t.error.msg.split(`
`).slice(-6).join(`
`)+`
`,!0))},de.postMessage({type:"init",url:Xe,ctl:ne,inp:He,sim:H})}Pt();const pe=e=>{n("status").textContent=e};function tt(){n("runBtn").disabled=E||!Ce,n("stopBtn").disabled=!E,n("pauseBtn").disabled=n("stepBtn").disabled=!E||!_e}function ot(){if(!Ce||E)return;y[B]=Me.get(),se();const e={...d},t=`import robo_sim, json
robo_sim.launch(json.loads(${JSON.stringify(JSON.stringify(y))}), world=json.loads(${JSON.stringify(JSON.stringify(e))}), robot=${JSON.stringify(n("robotSel").value)}, rtf=${+n("rtf").value})
`;E=!0,te=!1,n("pauseBtn").textContent="⏸",Q=[],be=[],M=null,Ne=[],Oe=[],Le={},le={},q.forEach(o=>le[o]=[]),n("out").textContent="",X(`
# ▶ `+Object.keys(y).join(" + ")+" · العالم: "+d.name+`
`),ne&&(new Uint8Array(ne,0,1)[0]=0),st(),de.postMessage({type:"run",code:t}),tt(),pe("شغّال"),setTimeout(()=>q.forEach(o=>I({op:"plot",spec:o})),1500)}let Pe=0;function ze(){E&&(I({op:"stop"}),clearTimeout(Pe),Pe=setTimeout(()=>{E&&ne&&(new Uint8Array(ne,0,1)[0]=2)},1500))}function st(){ye.length=0,clearTimeout(Pe),H&&Atomics.store(new Int32Array(H,0,2),0,0)}n("runBtn").onclick=ot;n("stopBtn").onclick=ze;let te=!1;n("pauseBtn").onclick=()=>{te=!te,I({op:te?"pause":"resume"}),n("pauseBtn").textContent=te?"▶":"⏸"};n("stepBtn").onclick=()=>{te=!0,n("pauseBtn").textContent="▶",I({op:"step",dt:.1})};n("rtf").onchange=()=>I({op:"rtf",v:+n("rtf").value});function Ve(e,t){const o=n("out"),s=document.createElement("span");(t||/\[(WARN|ERROR)\]/.test(e))&&(s.className="err"),s.textContent=e,o.appendChild(s),o.childNodes.length>800&&o.removeChild(o.firstChild),o.scrollTop=1e9}function X(e,t){const o=n("termOut"),s=document.createElement("span");for(t&&(s.className=t),s.textContent=e,o.appendChild(s);o.childNodes.length>1500;)o.removeChild(o.firstChild);n("termBox").scrollTop=1e9}const ae=[];let U=0;X(`# تيرمنال ros2: جرّب ros2 topic list، ros2 topic echo /odom، ros2 topic hz /scan، ros2 node info /robo_sim، ros2 interface show sensor_msgs/msg/LaserScan
# Ctrl+C يوقّف echo و hz و pub
`);n("termForm").onsubmit=e=>{e.preventDefault();const t=n("termIn").value.trim();if(t){if(ae.push(t),U=ae.length,n("termIn").value="",X("$ "+t+`
`,"cmd"),t==="clear"){n("termOut").textContent="";return}if(!E){X(`(شغّل المحاكاة الأول ▶: الأوامر بتكلّم الـ ROS graph وهو شغال)
`,"err");return}if(!_e){X(`(التيرمنال محتاج SharedArrayBuffer: حدّث الصفحة)
`,"err");return}I({op:"cli",line:t})}};n("termIn").onkeydown=e=>{if(e.key==="ArrowUp"&&U>0)U--,n("termIn").value=ae[U],e.preventDefault();else if(e.key==="ArrowDown")U=Math.min(ae.length,U+1),n("termIn").value=ae[U]||"",e.preventDefault();else if(e.key==="c"&&e.ctrlKey)I({op:"cli",line:"^C"}),e.preventDefault();else if(e.key==="Tab"){e.preventDefault();const t=n("termIn").value,o=t.split(" ").pop(),s=Object.keys(M&&M.topics||{}).concat((M&&M.nodes||[]).map(l=>"/"+l)).filter(l=>l.startsWith(o));s.length===1?n("termIn").value=t.slice(0,t.length-o.length)+s[0]+" ":s.length&&X(s.join("  ")+`
`)}};document.querySelectorAll(".btabs [role=tab]").forEach(e=>e.onclick=()=>{document.querySelectorAll(".btabs [role=tab]").forEach(t=>t.setAttribute("aria-selected",t===e)),n("termBox").hidden=e.dataset.b!=="term",n("out").hidden=e.dataset.b!=="out"});n("clrBtn").onclick=()=>{n("termOut").textContent="",n("out").textContent=""};function At(e){if(e.kind!=="world"){w=e,M=e.graph||M,e.truth_path&&(Q=e.truth_path),e.odom_path&&(be=e.odom_path),Ne=e.markers||[],Oe=e.paths||[];for(const t of e.maps||[])Le[t.topic]=t;for(const[t,o]of Object.entries(e.plots||{}))le[t]=o;n("clock").textContent="t = "+e.t.toFixed(2)+" s"+(e.paused?" ⏸":"")+(e.rtf!==1?" ×"+e.rtf:""),n("hud").textContent=`v ${e.v.toFixed(2)} m/s   ω ${e.w.toFixed(2)} rad/s
truth (${e.truth[0].toFixed(2)}, ${e.truth[1].toFixed(2)}, ${(e.truth[2]*180/Math.PI).toFixed(0)}°)
odom  (${e.odom[0].toFixed(2)}, ${e.odom[1].toFixed(2)}, ${(e.odom[2]*180/Math.PI).toFixed(0)}°)`+(e.bump?`
💥 bumper`:""),T==="graph"&&je(),Lt()}}setInterval(()=>{qe(),T==="plot"&&zt()},40);let T="world",N=!1,$=!1;const D=n("cvWorld"),ce=n("cvRviz");let g=60,$e=20,De=20;function We(e){const t=e.getBoundingClientRect(),o=devicePixelRatio||1;return(e.width!==Math.round(t.width*o)||e.height!==Math.round(t.height*o))&&(e.width=Math.round(t.width*o),e.height=Math.round(t.height*o)),o}function Z(){const e=n("vbody").getBoundingClientRect(),[t,o]=d.size;g=Math.max(20,Math.min((e.width-40)/t,(e.height-40)/o)),$e=(e.width-t*g)/2,De=(e.height-o*g)/2}addEventListener("resize",()=>{if(Z(),O){const e=n("three").getBoundingClientRect();O.setSize(e.width,e.height),z.aspect=e.width/e.height,z.updateProjectionMatrix()}});const h=e=>$e+e*g,u=e=>n("vbody").getBoundingClientRect().height-De-e*g;function we(e,t,o,s,l,r,c){if(e.save(),e.translate(h(t),u(o)),e.rotate(-s),e.globalAlpha=c?.45:1,ie[n("robotSel").value].mec){const a=r*.72*g;e.fillStyle=l,e.fillRect(-a,-a*.85,2*a,1.7*a),e.fillStyle="#0B1020";for(const[m,f]of[[1,1],[1,-1],[-1,1],[-1,-1]])e.fillRect(m*a*.62-a*.3,f*a*.98-a*.14,a*.6,a*.28);e.strokeStyle="#FFD43B",e.lineWidth=1.2;for(const[m,f]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const x=m*a*.62,P=f*a*.98,p=m*f;e.beginPath(),e.moveTo(x-a*.2,P-p*a*.1),e.lineTo(x+a*.2,P+p*a*.1),e.stroke()}}else e.fillStyle=l,e.beginPath(),e.arc(0,0,r*g,0,7),e.fill(),e.fillStyle="#0B1020",e.fillRect(-r*.6*g,-r*1.05*g,r*1.2*g,r*.28*g),e.fillRect(-r*.6*g,r*.77*g,r*1.2*g,r*.28*g);e.strokeStyle="#fff",e.lineWidth=2,e.beginPath(),e.moveTo(0,0),e.lineTo(r*g,0),e.stroke(),e.restore()}function Ft(e,t,o){const[s,l]=t.size;e.fillStyle="#EEF1F8",e.fillRect(h(0),u(l),s*g,l*g),e.strokeStyle="#D8DEEE",e.lineWidth=1,e.beginPath();for(let r=0;r<=s*2;r++)e.moveTo(h(r/2),u(0)),e.lineTo(h(r/2),u(l));for(let r=0;r<=l*2;r++)e.moveTo(h(0),u(r/2)),e.lineTo(h(s),u(r/2));e.stroke(),e.lineCap="round";for(const r of t.lines||[])e.strokeStyle="#111",e.lineWidth=Math.max(2,.036*g),e.beginPath(),r.forEach(([c,a],m)=>m?e.lineTo(h(c),u(a)):e.moveTo(h(c),u(a))),e.stroke();e.strokeStyle="#3A4466",e.lineWidth=Math.max(3,.05*g),e.beginPath();for(const[r,c,a,m]of t.walls)e.moveTo(h(r),u(c)),e.lineTo(h(a),u(m));e.stroke(),e.fillStyle="#8B95B8";for(const[r,c,a,m]of t.boxes||[])e.fillRect(h(r),u(c+m),a*g,m*g);e.fillStyle="#7884AA";for(const[r,c,a]of t.cylinders||[])e.beginPath(),e.arc(h(r),u(c),a*g,0,7),e.fill();t.goal&&(e.strokeStyle="#18B37E",e.lineWidth=3,e.beginPath(),e.arc(h(t.goal[0]),u(t.goal[1]),.15*g,0,7),e.stroke())}function me(e,t,o,s,l){!t||t.length<2||(e.strokeStyle=o,e.lineWidth=s,e.setLineDash(l||[]),e.beginPath(),t.forEach(([r,c],a)=>a?e.lineTo(h(r),u(c)):e.moveTo(h(r),u(c))),e.stroke(),e.setLineDash([]))}function qe(){T==="world"&&!N?Bt():T==="world"&&N?Ot():T==="rviz"&&Rt()}function Bt(){const e=We(D),t=D.getContext("2d");t.setTransform(e,0,0,e,0,0),t.clearRect(0,0,D.width,D.height),Z(),Ft(t,d);const o=ie[n("robotSel").value];if(w){const[s,l,r]=w.truth;if(w.scan){t.strokeStyle="rgba(255,60,60,.18)",t.lineWidth=1,t.beginPath();const c=s+o.lidar.x*Math.cos(r),a=l+o.lidar.x*Math.sin(r);w.scan.r.forEach((m,f)=>{if(m<0||f%3)return;const x=r+w.scan.a0+f*w.scan.da;t.moveTo(h(c),u(a)),t.lineTo(h(c+m*Math.cos(x)),u(a+m*Math.sin(x)))}),t.stroke()}me(t,Q,"#18B37E",2);for(const[c,a,m,f]of w.balls||[])t.fillStyle=f,t.beginPath(),t.arc(h(c),u(a),m*g,0,7),t.fill();we(t,s,l,r,"#5B3DF5",o.radius)}else{for(const[c,a,m,f]of d.balls||[])t.fillStyle=f,t.beginPath(),t.arc(h(c),u(a),m*g,0,7),t.fill();const[s,l,r]=d.start;we(t,s,l,r,"#5B3DF5",o.radius)}$&&Wt(t)}const A={grid:!0,robot:!0,tf:!0,scan:!0,odomPath:!0,truth:!1,paths:!0,markers:!0,maps:!0,fixed:"odom"};function Et(){const e=n("rvizOpts");e.innerHTML='<b>Global Options</b><label>Fixed Frame <select id="rvFixed"><option>odom</option><option value="world">world (ground truth)</option></select></label><b>Displays</b>'+[["grid","Grid"],["robot","RobotModel"],["tf","TF"],["scan","LaserScan /scan"],["odomPath","Odometry (trail)"],["truth","Ground truth (ghost)"],["paths","Path"],["markers","Marker"],["maps","Map"]].map(([t,o])=>`<label><input type="checkbox" data-k="${t}" ${A[t]?"checked":""}> ${o}</label>`).join(""),e.querySelectorAll("input").forEach(t=>t.onchange=()=>{A[t.dataset.k]=t.checked}),n("rvFixed").value=A.fixed,n("rvFixed").onchange=()=>{A.fixed=n("rvFixed").value}}Et();function Rt(){const e=We(ce),t=ce.getContext("2d");t.setTransform(e,0,0,e,0,0),Z();const o=ce.width/e,s=ce.height/e;if(t.fillStyle="#303040",t.fillRect(0,0,o,s),A.grid){t.strokeStyle="#4A4A5C",t.lineWidth=1,t.beginPath();for(let f=-20;f<=40;f++)t.moveTo(h(f),0),t.lineTo(h(f),s),t.moveTo(0,u(f)),t.lineTo(o,u(f));t.stroke()}for(const f of Object.values(Le))A.maps&&Nt(t,f);if(!w){t.fillStyle="#AAB",t.font="14px system-ui",t.fillText("شغّل المحاكاة ▶ عشان RViz يستقبل /tf و /scan و /odom",20,30);return}const l=A.fixed==="world",[r,c,a]=l?w.truth:w.odom,m=ie[n("robotSel").value];if(A.truth&&!l&&we(t,w.truth[0],w.truth[1],w.truth[2],"#18B37E",m.radius,!0),A.odomPath&&me(t,l?Q:be,"#FF3B30",2),A.truth&&!l&&me(t,Q,"rgba(24,179,126,.6)",2,[6,5]),A.scan&&w.scan){t.fillStyle="#FF2020";const f=r+m.lidar.x*Math.cos(a),x=c+m.lidar.x*Math.sin(a);w.scan.r.forEach((P,p)=>{if(P<0)return;const i=a+w.scan.a0+p*w.scan.da;t.fillRect(h(f+P*Math.cos(i))-1.5,u(x+P*Math.sin(i))-1.5,3,3)})}if(A.paths)for(const f of Oe)me(t,f.pts,"#49C2FF",2);if(A.markers)for(const f of Ne)Ct(t,f);A.robot&&we(t,r,c,a,"#C9CED8",m.radius),A.tf&&(Te(t,0,0,0,"odom",.5),Te(t,r,c,a,"base_footprint",.25,14),Te(t,r+m.lidar.x*Math.cos(a),c+m.lidar.x*Math.sin(a),a,"base_scan",.15,-4))}function Te(e,t,o,s,l,r,c=-4){e.lineWidth=2.5,e.strokeStyle="#FF4040",e.beginPath(),e.moveTo(h(t),u(o)),e.lineTo(h(t+r*Math.cos(s)),u(o+r*Math.sin(s))),e.stroke(),e.strokeStyle="#40E040",e.beginPath(),e.moveTo(h(t),u(o)),e.lineTo(h(t-r*Math.sin(s)),u(o+r*Math.cos(s))),e.stroke(),e.fillStyle="#E8E8F0",e.font="11px ui-monospace, monospace",e.fillText(l,h(t)+6,u(o)+c)}function Ct(e,t){const o=`rgba(${t.color[0]*255|0},${t.color[1]*255|0},${t.color[2]*255|0},${t.color[3]||1})`;if(e.fillStyle=o,e.strokeStyle=o,t.type===8||t.type===7||t.type===6)for(const[s,l]of t.pts){const r=Math.max(2,(t.sx||.05)*g);e.fillRect(h(s)-r/2,u(l)-r/2,r,r)}else if(t.type===4||t.type===5)e.lineWidth=Math.max(1,(t.sx||.02)*g),e.beginPath(),t.pts.forEach(([s,l],r)=>r&&(t.type===4||r%2)?e.lineTo(h(s),u(l)):e.moveTo(h(s),u(l))),e.stroke();else if(t.type===2||t.type===3)e.beginPath(),e.arc(h(t.x),u(t.y),Math.max(3,(t.sx||.1)*g/2),0,7),e.fill();else if(t.type===1){const s=(t.sx||.1)*g,l=(t.sy||.1)*g;e.fillRect(h(t.x)-s/2,u(t.y)-l/2,s,l)}else t.type===9?(e.font="13px system-ui",e.fillText(t.text,h(t.x),u(t.y))):t.type===0&&(e.lineWidth=3,e.beginPath(),e.moveTo(h(t.x),u(t.y)),e.lineTo(h(t.x+(t.sx||.3)),u(t.y)),e.stroke())}function Nt(e,t){if(!t._img){const o=document.createElement("canvas");o.width=t.w,o.height=t.h;const s=o.getContext("2d"),l=s.createImageData(t.w,t.h);for(let r=0;r<t.h;r++)for(let c=0;c<t.w;c++){const a=t.data[r*t.w+c],m=((t.h-1-r)*t.w+c)*4,f=a<0?128:255-a*2.55;l.data[m]=l.data[m+1]=l.data[m+2]=f,l.data[m+3]=200}s.putImageData(l,0,0),t._img=o}e.imageSmoothingEnabled=!1,e.drawImage(t._img,h(t.ox),u(t.oy+t.h*t.res),t.w*t.res*g,t.h*t.res*g)}let O=null,C=null,z=null,he=null,J=null,Ae=null,Fe=[];function Ie(){const e=n("three"),t=e.getBoundingClientRect();O||(O=new at({antialias:!0}),O.setPixelRatio(devicePixelRatio||1),e.appendChild(O.domElement),z=new it(50,1,.05,100),he=new ct(z,O.domElement)),O.setSize(t.width||600,t.height||400),z.aspect=(t.width||600)/(t.height||400),z.updateProjectionMatrix(),C=new ft,C.background=new dt("#BFD3F2"),C.add(new pt(16777215,4478310,1.1));const o=new mt(16777215,1);o.position.set(3,-4,8),C.add(o);const[s,l]=d.size,r=new L(new Ge(s,l),new j({color:"#E4E8F2"}));r.position.set(s/2,l/2,0),C.add(r);const c=new ht(Math.max(s,l),Math.max(s,l)*2,12107990,13489123);c.rotation.x=Math.PI/2,c.position.set(Math.max(s,l)/2,Math.max(s,l)/2,.001),C.add(c);const a=new j({color:"#7782A8"});for(const[p,i,_,b]of d.walls){const k=Math.hypot(_-p,b-i)||.01,R=new L(new ve(k,.05,.3),a);R.position.set((p+_)/2,(i+b)/2,.15),R.rotation.z=Math.atan2(b-i,_-p),C.add(R)}for(const[p,i,_,b]of d.boxes||[]){const k=new L(new ve(_,b,.45),new j({color:"#B98A55"}));k.position.set(p+_/2,i+b/2,.225),C.add(k)}for(const[p,i,_]of d.cylinders||[]){const b=new L(new ke(_,_,.5,24),new j({color:"#5D6B9E"}));b.rotation.x=Math.PI/2,b.position.set(p,i,.25),C.add(b)}for(const p of d.lines||[])for(let i=1;i<p.length;i++){const[_,b]=p[i-1],[k,R]=p[i],ee=Math.hypot(k-_,R-b),V=new L(new Ge(ee,.036),new ut({color:"#111"}));V.position.set((_+k)/2,(b+R)/2,.002),V.rotation.z=Math.atan2(R-b,k-_),C.add(V)}Fe=(d.balls||[]).map(([p,i,_,b])=>{const k=new L(new _t(_,20,14),new j({color:b}));return k.position.set(p,i,_),C.add(k),k});const m=ie[n("robotSel").value];J=new gt;const f=new L(new ke(m.radius,m.radius,.12,32),new j({color:"#2A2F3E"}));f.rotation.x=Math.PI/2,f.position.z=.08,J.add(f);const x=new L(new ke(.035,.035,.03,20),new j({color:"#5B3DF5"}));x.rotation.x=Math.PI/2,x.position.set(m.lidar.x,0,.16),J.add(x);const P=new L(new ve(.05,.02,.02),new j({color:"#FFD43B"}));P.position.set(m.radius-.02,0,.15),J.add(P),C.add(J),Ae=new yt(new wt,new bt({color:16719904,size:.035})),C.add(Ae),z.up.set(0,0,1),z.position.set(s/2,-l*.55,Math.max(s,l)*.95),he.target.set(s/2,l/2,0),he.update()}function Ot(){O||Ie();const[e,t,o]=w?w.truth:d.start;if(J.position.set(e,t,0),J.rotation.z=o,w&&w.scan){const s=ie[n("robotSel").value],l=e+s.lidar.x*Math.cos(o),r=t+s.lidar.x*Math.sin(o),c=[];w.scan.r.forEach((a,m)=>{if(a<0)return;const f=o+w.scan.a0+m*w.scan.da;c.push(l+a*Math.cos(f),r+a*Math.sin(f),.17)}),Ae.geometry.setAttribute("position",new xt(c,3))}w&&(w.balls||[]).forEach((s,l)=>Fe[l]&&Fe[l].position.set(s[0],s[1],s[2])),he.update(),O.render(C,z)}n("dimBtn").onclick=()=>{N=!N,n("dimBtn").textContent=N?"2D":"3D",n("three").hidden=!N||T!=="world",n("cvWorld").hidden=N||T!=="world",N&&($=!1,n("editBtn").classList.remove("on"),n("edTools").hidden=!0,Ie())};let Se=!0;function je(){if(!M){n("graphBox").innerHTML='<p style="padding:20px;color:#8E9AC2">شغّل المحاكاة ▶ عشان تشوف الـ nodes والـ topics</p>';return}const e=/^\/(tf|tf_static|clock|robot_description|joint_states|parameter_events|rosout)$/,t=Object.entries(M.topics).filter(([p])=>!Se||!e.test(p)),o=M.nodes,s=o.filter(p=>t.some(([,i])=>i.pub.includes(p))&&!t.some(([,i])=>i.sub.includes(p))),l=o.filter(p=>s.includes(p)||p==="robo_sim"),r=o.filter(p=>!l.includes(p)),c=46,a=Math.max(l.length,r.length,t.length)*c+60,m=Math.max(760,n("graphBox").clientWidth-4),f={};l.forEach((p,i)=>f["n:"+p]=[110,50+i*c*Math.max(1,t.length/Math.max(1,l.length))]),r.forEach((p,i)=>f["n:"+p]=[m-110,50+i*c*Math.max(1,t.length/Math.max(1,r.length))]),t.forEach(([p],i)=>f["t:"+p]=[m/2,40+i*c]);let x=`<svg width="${m}" height="${a}" font-family="ui-monospace, monospace" font-size="12"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#8E9AC2"/></marker></defs>`;const P=(p,i,_)=>{const[b,k]=f[p],[R,ee]=f[i],V=b+(R>b?85:-85),xe=R+(R>b?-95:95);x+=`<path d="M${V},${k} C${(V+xe)/2},${k} ${(V+xe)/2},${ee} ${xe},${ee}" fill="none" stroke="${_}" stroke-width="1.4" marker-end="url(#ah)"/>`};for(const[p,i]of t){for(const _ of i.pub)f["n:"+_]&&P("n:"+_,"t:"+p,"#5B7BD5");for(const _ of i.sub)f["n:"+_]&&P("t:"+p,"n:"+_,"#18B37E")}for(const p of o){const[i,_]=f["n:"+p];x+=`<ellipse cx="${i}" cy="${_}" rx="88" ry="17" fill="#1D2542" stroke="#7B5CFF"/><text x="${i}" y="${_+4}" text-anchor="middle" fill="#E6EBFF">/${p}</text>`}for(const[p,i]of t){const[_,b]=f["t:"+p];x+=`<rect x="${_-95}" y="${b-15}" width="190" height="30" rx="4" fill="#10162B" stroke="#3A4A7A"/><text x="${_}" y="${b+4}" text-anchor="middle" fill="#B8C4FF">${p}</text><title>${i.type}</title>`}x+="</svg>",n("graphBox").innerHTML=`<div style="padding:6px 10px;color:#8E9AC2;font:12px system-ui;direction:rtl"><label><input type="checkbox" id="gDbg" ${Se?"checked":""}> اخفي الـ topics بتاعة النظام (tf و clock…)</label> · الأزرق: publish، والأخضر: subscribe</div>`+x,n("gDbg").onchange=()=>{Se=n("gDbg").checked,je()}}const q=["/odom.twist.twist.linear.x","/cmd_vel.linear.x"];{const e=new URLSearchParams(location.search).get("ex");e&&S[e]&&S[e].plots&&(q.length=0,q.push(...S[e].plots))}{let e=null;try{e=localStorage.getItem("robosim-files")}catch{}!e&&!new URLSearchParams(location.search).get("ex")&&setTimeout(()=>{Ke(),n("exDlg").showModal()},300)}const fe=["#FF5A5A","#49C2FF","#18B37E","#FFD43B","#B48CFF","#FF8A1F"];function Lt(){if(!M)return;const e=n("plotList");if(e.dataset.n===String(Object.keys(M.topics).length))return;e.dataset.n=Object.keys(M.topics).length;const t={"nav_msgs/msg/Odometry":["/pose/pose/position/x","/pose/pose/position/y","/twist/twist/linear/x","/twist/twist/angular/z"],"geometry_msgs/msg/Twist":["/linear/x","/angular/z"],"sensor_msgs/msg/Imu":["/angular_velocity/z","/linear_acceleration/x"],"sensor_msgs/msg/Range":["/range"]};e.innerHTML=Object.entries(M.topics).flatMap(([o,s])=>(t[s.type]||[]).map(l=>`<option value="${o}${l}">`)).join("")}n("plotForm").onsubmit=e=>{e.preventDefault();const t=n("plotIn").value.trim();if(!t)return;const s=Object.keys(M&&M.topics||{}).filter(r=>t.startsWith(r+"/")).sort((r,c)=>c.length-r.length)[0];if(!s){W("اكتب topic موجود، زي /odom/twist/twist/linear/x");return}const l=s+"."+t.slice(s.length+1).split("/").join(".");q.includes(l)||q.push(l),le[l]=le[l]||[],I({op:"plot",spec:l}),n("plotIn").value=""};function zt(){const e=n("cvPlot"),t=We(e),o=e.getContext("2d");o.setTransform(t,0,0,t,0,0);const s=e.width/t,l=e.height/t;o.fillStyle="#10162B",o.fillRect(0,0,s,l);const r=q.map(i=>[i,le[i]||[]]).filter(([,i])=>i.length);if(o.fillStyle="#8E9AC2",o.font="12px ui-monospace, monospace",!r.length){o.fillText(E?"بيجمّع…":"شغّل المحاكاة ▶",20,30);return}const c=r.flatMap(([,i])=>i),a=Math.max(...c.map(i=>i[0])),m=a-20;let f=Math.min(...c.map(i=>i[1])),x=Math.max(...c.map(i=>i[1]));x-f<1e-6&&(x+=.5,f-=.5);const P=i=>50+(i-m)/20*(s-70),p=i=>l-30-(i-f)/(x-f)*(l-50);o.strokeStyle="#26304F",o.beginPath();for(let i=0;i<=4;i++){const _=f+(x-f)*i/4;o.moveTo(50,p(_)),o.lineTo(s-20,p(_)),o.fillText(_.toFixed(2),4,p(_)+4)}o.stroke(),r.forEach(([i,_],b)=>{o.strokeStyle=fe[b%fe.length],o.lineWidth=2,o.beginPath(),_.filter(k=>k[0]>=m).forEach(([k,R],ee)=>ee?o.lineTo(P(k),p(R)):o.moveTo(P(k),p(R))),o.stroke(),o.fillStyle=fe[b%fe.length],o.fillText(i.replace(".","/").split(".").join("/"),60,20+b*16)}),o.fillStyle="#8E9AC2",o.fillText("t (s) · آخر 20 ثانية",s-160,l-8)}document.querySelectorAll(".vtabs [role=tab]").forEach(e=>e.onclick=()=>{T=e.dataset.v,document.querySelectorAll(".vtabs [role=tab]").forEach(t=>t.setAttribute("aria-selected",t===e)),n("cvWorld").hidden=!(T==="world"&&!N),n("three").hidden=!(T==="world"&&N),n("cvRviz").hidden=T!=="rviz",n("graphBox").hidden=T!=="graph",n("plotBox").hidden=T!=="plot",n("rvizOpts").hidden=T!=="rviz",n("optWorld").hidden=T!=="world",n("edTools").hidden=!(T==="world"&&$),n("hud").hidden=T==="graph"||T==="plot",T==="graph"&&je()});const nt={w:[.2,0],x:[-.2,0],a:[0,1.2],d:[0,-1.2],s:[0,0]};let Ue=null;function Be(e){if(!E){W("شغّل المحاكاة الأول ▶");return}const[t,o]=nt[e];I({op:"key",v:t,w:o})}document.querySelectorAll(".teleop button").forEach(e=>{e.onpointerdown=()=>{Be(e.dataset.k),Ue=setInterval(()=>Be(e.dataset.k),100)},e.onpointerup=e.onpointerleave=()=>{clearInterval(Ue)}});n("vbody").addEventListener("keydown",e=>{const t={ArrowUp:"w",ArrowDown:"x",ArrowLeft:"a",ArrowRight:"d"," ":"s"}[e.key]||e.key.toLowerCase();nt[t]&&(Be(t),e.preventDefault())});let F="wall",v=null,oe=null;const $t=[["wall","🧱 حيطة"],["box","📦 صندوق"],["cyl","⚪ عمود"],["ball","🟠 كورة"],["line","➖ خط أسود"],["start","🤖 البداية"],["goal","🎯 هدف"],["erase","🧽 امسح"]];function ue(){n("edTools").innerHTML=`<div class="row">${$t.map(([e,t])=>`<button class="sb${F===e?" on":""}" data-t="${e}">${t}</button>`).join("")}</div>
  <div class="row">العرض <input id="edW" type="number" step="0.5" min="2" max="30" value="${d.size[0]}"> الطول <input id="edH" type="number" step="0.5" min="2" max="30" value="${d.size[1]}"> م</div>
  <div class="row"><button class="sb" id="edSave">💾 احفظ</button><button class="sb" id="edExport">⬇ JSON</button><label class="sb">⬆ JSON<input type="file" id="edImport" accept=".json" hidden></label><button class="sb" id="edClear">🗑 فاضي</button></div>
  <small>اسحب عشان ترسم حيطة أو صندوق، ودوس للعمود والكورة. الخط الأسود: دوس نقطة نقطة، ودبل كليك يخلّصه. كل حاجة على شبكة 5 سم.</small>`,n("edTools").querySelectorAll("[data-t]").forEach(e=>e.onclick=()=>{F=e.dataset.t,oe=null,ue()}),n("edW").onchange=n("edH").onchange=()=>{const e=+n("edW").value,t=+n("edH").value;d.walls=d.walls.filter(o=>!lt(o)),d.size=[e,t],d.walls.unshift(...G(e,t)),Z()},n("edSave").onclick=()=>{const e=prompt("اسم العالم",d.name.startsWith("⭐")?d.name:"عالمي");if(e){d.name=e,ge[e]=structuredClone(d);try{localStorage.setItem("robosim-worlds",JSON.stringify(ge))}catch{}K="my:"+e,Qe(),W("💾 اتحفظ")}},n("edExport").onclick=()=>{const e=document.createElement("a");e.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:"application/json"})),e.download=(d.name||"world")+".robosim.json",e.click()},n("edImport").onchange=async e=>{try{const t=JSON.parse(await e.target.files[0].text());if(!t.size||!t.walls)throw 0;d=t,Z(),ue(),W("⬆ اتحمّل")}catch{W("الملف ده مش عالم روبو سيم")}},n("edClear").onclick=()=>{d={name:"عالم جديد",size:d.size,walls:G(...d.size),boxes:[],cylinders:[],balls:[],lines:[],start:[.5,.5,0]},ue()}}const lt=([e,t,o,s])=>{const[l,r]=d.size;return t===0&&s===0||t===r&&s===r||e===0&&o===0||e===l&&o===l};n("editBtn").onclick=()=>{if(E){W("وقّف المحاكاة الأول عشان تعدّل العالم");return}$=!$,n("editBtn").classList.toggle("on",$),n("edTools").hidden=!$,$&&(w=null,Q=[],K.startsWith("my:")||(d.name=d.name+" (نسخة)"),ue())};const Je=e=>Math.round(e*20)/20;function rt(e){const t=D.getBoundingClientRect();return[Je((e.clientX-t.left-$e)/g),Je((t.height-De-(e.clientY-t.top))/g)]}D.addEventListener("pointerdown",e=>{if(!$)return;const[t,o]=rt(e);F==="wall"||F==="box"||F==="start"?v=[t,o,t,o]:F==="cyl"?d.cylinders.push([t,o,.15]):F==="ball"?d.balls.push([t,o,.05,"#FF8A1F"]):F==="goal"?d.goal=[t,o]:F==="line"?oe?oe.push([t,o]):(oe=[[t,o]],d.lines.push(oe)):F==="erase"&&Dt(t,o)});D.addEventListener("dblclick",()=>{oe=null});D.addEventListener("pointermove",e=>{if(v){const[t,o]=rt(e);v[2]=t,v[3]=o}});D.addEventListener("pointerup",()=>{if(!v)return;const[e,t,o,s]=v;v=null,F==="wall"&&Math.hypot(o-e,s-t)>.04?d.walls.push([e,t,o,s]):F==="box"&&Math.abs(o-e)>.04&&Math.abs(s-t)>.04?d.boxes.push([Math.min(e,o),Math.min(t,s),Math.abs(o-e),Math.abs(s-t)]):F==="start"&&(d.start=[e,t,Math.hypot(o-e,s-t)>.04?Math.atan2(s-t,o-e):d.start[2]])});function Dt(e,t){const o=(s,l,r,c)=>{const a=r-s,m=c-l,f=a*a+m*m||1e-9,x=Math.max(0,Math.min(1,((e-s)*a+(t-l)*m)/f));return Math.hypot(e-s-x*a,t-l-x*m)<.1};d.walls=d.walls.filter(s=>lt(s)||!o(...s)),d.boxes=d.boxes.filter(([s,l,r,c])=>!(e>s&&e<s+r&&t>l&&t<l+c)),d.cylinders=d.cylinders.filter(([s,l,r])=>Math.hypot(e-s,t-l)>r+.05),d.balls=d.balls.filter(([s,l])=>Math.hypot(e-s,t-l)>.12),d.lines=d.lines.filter(s=>!s.some(([l,r],c)=>c&&o(s[c-1][0],s[c-1][1],l,r)))}function Wt(e){v&&F==="wall"&&(e.strokeStyle="#7B5CFF",e.lineWidth=4,e.beginPath(),e.moveTo(h(v[0]),u(v[1])),e.lineTo(h(v[2]),u(v[3])),e.stroke()),v&&F==="box"&&(e.fillStyle="rgba(123,92,255,.4)",e.fillRect(h(Math.min(v[0],v[2])),u(Math.max(v[1],v[3])),Math.abs(v[2]-v[0])*g,Math.abs(v[3]-v[1])*g))}Z();qe();
